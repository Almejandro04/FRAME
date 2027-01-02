const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),Module=require('node:module');
const code=ts.transpileModule(fs.readFileSync('src/data/works.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const m=new Module('works.ts',module);m._compile(code,'works.ts');
const works=[...m.exports.WORKS,...require('../src/data/catalogSeed.json').works];
const sql=fs.readFileSync('supabase/migrations/0002_personal_studio.sql','utf8');
const [,seed]=sql.match(/\$frame_seed\$([\s\S]+?)\$frame_seed\$/)||[];
assert.ok(seed,'canonical seed marker');
const rows=JSON.parse(seed);
assert.equal(rows.length,64);assert.equal(new Set(rows.map(x=>x.work_key)).size,64);
for(const w of works){const key=(w.provider??'met')+':'+(w.providerId??String(w.id));const r=rows.find(x=>x.work_key===key);
assert.deepEqual(r,{work_key:key,provider:w.provider??'met',provider_work_id:w.providerId??String(w.id),title:w.title,artist:w.artist,date_label:w.date,medium:w.medium,dimensions:w.dimensions,credit_line:w.creditLine,accession_number:w.accessionNumber,image_url:w.image,source_url:w.source,image_width:w.imageWidth,image_height:w.imageHeight});
assert.equal(w.publicDomain,true);assert.ok(fs.existsSync('public'+w.image));}
console.log('64 SQL canonical artwork records exactly match verified local catalog');
