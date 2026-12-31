# Modelo de datos

## Situación actual

El prototipo usa constantes TypeScript: [works.ts](../src/data/works.ts) contiene cuatro pinturas verificadas del Met, dimensiones y rutas locales; [exhibitions.ts](../src/data/exhibitions.ts) contiene la selección y el orden de Terracota. [hubThemes.ts](../src/data/hubThemes.ts) deriva temas y selecciones sobre ese corpus. No hay una base remota ni persistencia de curación.

## ER previsto, basado en SQL existente

Fuente: [supabase/migrations/0001_initial_schema.sql](../supabase/migrations/0001_initial_schema.sql). Es DDL revisable, todavía no aplicado ni validado contra una instancia real.

```mermaid
erDiagram
    AUTH_USERS ||--o{ EXHIBITIONS : owns
    EXHIBITIONS ||--o{ ROOMS : contains
    EXHIBITIONS ||--o{ EXHIBITION_ARTWORKS : includes
    ROOMS ||--o{ EXHIBITION_ARTWORKS : places
    EXHIBITIONS ||--o{ EXHIBITION_SNAPSHOTS : versions
    AUTH_USERS |o--o{ EXHIBITION_SNAPSHOTS : published_by
    AUTH_USERS {
        uuid id PK
    }
    EXHIBITIONS {
        uuid id PK
        uuid owner_id FK
        text slug
        text title
        text subtitle
        text style
        text edition
        text status
        timestamptz published_at
    }
    ROOMS {
        uuid id PK
        uuid exhibition_id FK
        integer position
        text name
        text style
        text notes
    }
    EXHIBITION_ARTWORKS {
        uuid id PK
        uuid exhibition_id FK
        uuid room_id FK
        integer position
        text provider
        text provider_work_id
        text title
        text artist
        text image_url
        text source_url
        boolean public_domain
    }
    EXHIBITION_SNAPSHOTS {
        uuid id PK
        uuid exhibition_id FK
        integer version
        uuid published_by FK
        timestamptz published_at
        jsonb payload
    }
```

Cardinalidades de creación: una exposición puede tener inicialmente cero salas y obras; la publicación debe exigir contenido. Cada sala y obra pertenece a una única exposición. Una obra referencia sala y exposición mediante clave compuesta, evitando asociarla a una sala de otra exposición. Se permiten varias obras por sala; cada referencia de proveedor es única por exposición.

| Entidad SQL | Datos y reglas |
| --- | --- |
| `auth.users` | Identidad de Supabase (externa a la migración). |
| `exhibitions` | Dueño, slug, título, subtítulo, estilo, edición; estado draft/published coherente con published_at. Slug único por dueño y único entre exposiciones publicadas. |
| `rooms` | Nombre, posición no negativa, estilo, notas de hasta 2000 caracteres, fechas. El estilo permitido actualmente es terracotta. |
| `exhibition_artworks` | Proveedor met/artic, identificador, título, autor, fecha, técnica, dimensiones, crédito, número de inventario, URL de imagen/fuente HTTPS, anchura/altura opcionales y positivas, dominio público obligatorio mediante CHECK. |
| `exhibition_snapshots` | Copia JSON del contenido, versión positiva única por exposición, fecha y autor de publicación (nullable si se elimina el usuario). |

La migración usa claves UUID, índices y borrado en cascada para las entidades de una exposición. El orden usa position y desempate por id, no una restricción de posiciones únicas. El payload de formato 1 incluye exposición, salas y obras con metadatos; no guarda una copia binaria de la pintura. Aún no existe una columna específica de comentario del curador por obra.

## RLS y publicación

Las tablas habilitan Row Level Security. Roles autenticados leen sus propios borradores y publicaciones; las escrituras directas en exposición, sala y obra se limitan a borradores propios. Las funciones auxiliares de seguridad verifican propiedad, estado y publicación. Los clientes no reciben permisos de escritura sobre snapshots.

- `frame_publish_exhibition(id)` verifica sesión y propiedad, bloquea la fila, exige al menos una sala y una obra, construye el payload ordenado, incrementa versión e inserta instantánea, y marca la exposición publicada.
- `frame_reopen_exhibition(id)` devuelve una exposición publicada propia al estado draft. Conserva instantáneas históricas, pero oculta sus datos al público mientras el estado siga en borrador.
- El SELECT público de snapshots se permite cuando la exposición padre sigue publicada; el dueño puede leer sus propios snapshots. La política no limita automáticamente la consulta a la última versión.

## Validaciones necesarias antes de usar la migración

- Confirmar la intención de publicar solo borradores: el RPC actual comprueba propiedad, no rechaza explícitamente una exposición ya publicada. Probar publicación repetida y concurrente, incluido conflicto de slug y edición de salas/obras durante publicación.
- Definir si son visibles versiones históricas o solo la versión actual; adaptar la política de lectura si el requisito exige únicamente esta última.
- Verificar con la API de museo el dominio público y la URL confiable: los CHECK existentes no certifican autenticidad, licencias, origen ni dominio específico.
- Probar permisos con dos usuarios, un tercero sin cuenta, IDs ajenos y escrituras manipuladas; comprobar consistencia de posiciones, límites de texto/payload, borrado, reapertura y snapshots.
- Confirmar las necesidades de textos de obra y nuevos estilos antes de ampliar el esquema. Las variables de entorno se documentan en [.env.example](../.env.example); no deben exportarse secretos al navegador.

[Arquitectura](ARCHITECTURE.md) · [Producto](PRODUCT.md) · [Decisiones](DECISIONS.md)
