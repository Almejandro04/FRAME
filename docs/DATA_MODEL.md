# Modelo de datos

## Situación actual

El prototipo usa constantes TypeScript: [works.ts](../src/data/works.ts) contiene cuatro pinturas verificadas del Met, dimensiones y rutas locales; [exhibitions.ts](../src/data/exhibitions.ts) contiene la selección y el orden de Terracota. [hubThemes.ts](../src/data/hubThemes.ts) deriva temas y selecciones sobre ese corpus. La persistencia remota del Estudio existe en código pero está inactiva sin configurar Supabase; su SQL se probó en PostgreSQL independiente con un stub de auth, no contra un proyecto real.

## Borrador local del Estudio

El borrador de invitado vive en el navegador, en `localStorage`, bajo la clave versionada `frame:studio:draft:v1` ([studioDraft.ts](../src/data/studioDraft.ts)):

```json
{ "version": 1, "title": "Cuaderno de luz", "workKeys": ["met:436525", "met:436535"] }
```

- `version` debe ser exactamente `1`; una versión desconocida invalida el borrador.
- `title` es texto plano de 1 a 80 caracteres tras recortar espacios; se rechazan `<`, `>` y caracteres de control, y nunca se guarda HTML.
- `workKeys` es una lista única de hasta 12 claves `provider:id` presentes en las 64 obras del catálogo local verificado. No se guardan URLs, metadatos copiados ni claves de resultados remotos sin ficha local.
- Al leer, un JSON corrupto, un esquema inválido, una clave desconocida, duplicados o un exceso de obras se descartan y se elimina la entrada inválida. Si el almacenamiento no está disponible (modo privado, cuota o bloqueo), el Estudio lo comunica y no simula un guardado.
- El guardado es explícito mediante el botón del Estudio. Cuando hay cambios, el botón indica Guardar y recorrer; la vista previa guarda antes de navegar a `/?mi-galeria=1`; «Mi galería» del Atrio lee el borrador al arrancar. Sin borrador no hay obras ni título y la paleta es neutra.
- La identidad de paleta del invitado es un UUID estable por navegador en la clave separada `frame:studio:gallery-identity:v1` (no cambia la forma del borrador anterior). Un borrador vacío usa siempre la paleta blanca.
- El borrador de invitado no se sincroniza entre navegadores ni usuarios. Con cuenta configurada, el borrador remoto vive solo en el servidor (nunca se copia a `localStorage`); el de invitado guardado solo entra en el editor mediante importación explícita cuando la cuenta no tiene aún galería remota, y nada se sube hasta guardar. Tablas `exhibitions`/`rooms`/`exhibition_artworks`/`exhibition_snapshots` y publicación siguen el diseño descrito abajo.

## Borrador remoto del Estudio (si hay cuenta configurada)

- `GET /api/studio` devuelve el borrador del usuario verificado (`getUser()`): título, claves, UUID de galería (identidad de paleta) y revisión, junto al `userId` verificado para que el cliente compruebe el alcance. `POST /api/studio` exige `expectedRevision` y `expectedUserId`; este último solo es una guarda contra cambios de cuenta entre pestañas y debe coincidir con el `getUser()` del servidor — nunca autentica.
- La validación de título (1–80, texto plano, sin `<`/`>` ni caracteres de control) y de claves (hasta 12 conocidas y únicas) es la misma en cliente, servidor y SQL. Los conflictos de revisión responden `409` y exigen recarga explícita; las ediciones sin guardar se conservan ante un fallo de guardado.
- Sin configuración, el servidor rechaza claves secret/service-role en el slot publicable y URLs HTTP que no sean loopback explícito. El acceso real en Supabase sigue requiriendo URL y clave publicable de un proyecto propio, aplicar la migración allí y probarlo en vivo.

## Modelo relacional del Estudio y futura publicación

Fuentes: [0001_initial_schema.sql](../supabase/migrations/0001_initial_schema.sql) (fundación) y [0002_personal_studio.sql](../supabase/migrations/0002_personal_studio.sql) (borrador privado). Ambas migraciones se ejecutaron en PostgreSQL 18 aislado con identidad simulada; falta aplicar y validar en Supabase real.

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
| `rooms` | Nombre, posición no negativa, estilo, notas de hasta 2000 caracteres, fechas. Los estilos de base son terracotta y personal; el Estudio crea una sala personal. |
| `exhibition_artworks` | Proveedor met/artic/cleveland, identificador, título, autor, fecha, técnica, dimensiones, crédito, número de inventario, ruta local canónica de imagen o URL HTTPS y fuente HTTPS, anchura/altura opcionales y positivas, dominio público obligatorio mediante CHECK. |
| `exhibition_snapshots` | Copia JSON del contenido, versión positiva única por exposición, fecha y autor de publicación (nullable si se elimina el usuario). |

La migración usa claves UUID, índices y borrado en cascada para las entidades de una exposición. El orden usa position y desempate por id, no una restricción de posiciones únicas. El payload de formato 1 incluye exposición, salas y obras con metadatos; no guarda una copia binaria de la pintura. Aún no existe una columna específica de comentario del curador por obra.

## RLS y publicación

Las tablas habilitan Row Level Security. Los roles autenticados leen sus propios registros; 0002 revoca escrituras directas sobre exposiciones, salas, obras e instantáneas. Solo se puede guardar una galería personal mediante frame_save_personal_gallery; esta función obtiene auth.uid(), verifica título y máximo 12 claves únicas del catálogo canónico privado, bloquea la fila y comprueba revisión optimista. El contenido se actualiza en una transacción y frame_get_personal_gallery devuelve únicamente el borrador propio. El permiso de ejecución de publicación y reapertura se revoca hasta #6. Las siguientes funciones de 0001 son diseño de la fase de publicación, no funcionalidad habilitada.

- `frame_publish_exhibition(id)` verifica sesión y propiedad, bloquea la fila, exige al menos una sala y una obra, construye el payload ordenado, incrementa versión e inserta instantánea, y marca la exposición publicada.
- `frame_reopen_exhibition(id)` devuelve una exposición publicada propia al estado draft. Conserva instantáneas históricas, pero oculta sus datos al público mientras el estado siga en borrador.
- El SELECT público de snapshots se permite cuando la exposición padre sigue publicada; el dueño puede leer sus propios snapshots. La política no limita automáticamente la consulta a la última versión.

## Validaciones pendientes en Supabase real y fase #6

- Confirmar la intención de publicar solo borradores: el RPC actual comprueba propiedad, no rechaza explícitamente una exposición ya publicada. Probar publicación repetida y concurrente, incluido conflicto de slug y edición de salas/obras durante publicación.
- Definir si son visibles versiones históricas o solo la versión actual; adaptar la política de lectura si el requisito exige únicamente esta última.
- Verificar con la API de museo el dominio público y la URL confiable: los CHECK existentes no certifican autenticidad, licencias, origen ni dominio específico.
- Repetir en Supabase real las pruebas que ya pasaron en PostgreSQL aislado (usuarios A/B, anónimo, escrituras manipuladas y conflicto de concurrencia); comprobar consistencia de posiciones, límites de texto/payload, borrado, reapertura y snapshots.
- Confirmar las necesidades de textos de obra y nuevos estilos antes de ampliar el esquema. Las variables de entorno se documentan en [.env.example](../.env.example); no deben exportarse secretos al navegador.

[Arquitectura](ARCHITECTURE.md) · [Producto](PRODUCT.md) · [Decisiones](DECISIONS.md)
