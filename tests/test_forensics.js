const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const vm=require('node:vm');
const ctx={URL,window:{crypto:crypto.webcrypto},TextEncoder};
vm.runInNewContext(fs.readFileSync('public/forensics.js','utf8'),ctx);
const F=ctx.window.CyberForensics;
(async()=>{
for(const [input,type] of [['8.8.8.8','IPv4'],['2001:4860:4860::8888','IPv6'],['hxxps://example[.]org/path','URL'],['EXAMPLE.ORG','Dominio'],['CVE-2025-12345','CVE'],['a'.repeat(32),'MD5'],['b'.repeat(40),'SHA-1'],['c'.repeat(64),'SHA-256'],['999.1.1.1','Non riconosciuto'],['<script>','Non riconosciuto'],['https://user:pass@example.org','Non riconosciuto']])assert.equal(F.classify(input).type,type,input);
for(const ip of ['10.0.0.1','127.0.0.1','192.168.1.3','192.0.2.1','::1','fc00::1','2001:db8::1']) assert.equal(F.ipInfo(ip).local,true,ip);
assert.doesNotMatch(F.ipResult('10.0.0.1'),/virustotal/);
assert.match(F.ipResult('8.8.8.8'),/virustotal/);
assert.match(F.domainResult('hxxps://example[.]org/path'),/dns.google\/resolve\?name=example.org/);
assert.doesNotMatch(F.domainResult('my.local'),/virustotal/);
assert.equal(F.route('CVE-2025-12345').tool,'cve');
assert.equal(F.iocs('example.org example[.]org\n8.8.8.8').length,2);
for(const bytes of [Buffer.from(''),Buffer.from('abc'),Buffer.from('è🔍'),crypto.randomBytes(10000)]){
 const result=await F.digests(bytes);
 for(const [name,value] of Object.entries(result))assert.equal(value,crypto.createHash(name.toLowerCase().replace('-','')).update(bytes).digest('hex'));
}
assert.match(F.report({case:'CASE-1',evidence:'Evidence'}),/CASE-1[\s\S]*Evidence/);
assert.match(F.tool('ip','"><script>'),/&quot;&gt;&lt;script&gt;/);
console.log('Forensics checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
