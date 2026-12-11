// ทดสอบการคำนวณเงินในบิล (ดึงฟังก์ชันจาก index.html มารันตรง ๆ) — รัน: node --test tests/bill-math.test.js
const test=require('node:test'), assert=require('node:assert'), fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const grab=re=>{ const m=re.exec(src); if(!m) throw new Error('ไม่พบโค้ด: '+re); return m[0]; };
const code=[grab(/const VAT_RATE=[^\n]*/), grab(/const r2=[^\n]*/), grab(/function billCalc\(b\)\{[\s\S]*?\n\}/), grab(/function bahtText\(n\)\{[\s\S]*?\n\}/)].join('\n');
const {r2, billCalc, bahtText}=new Function(code+'\nreturn {r2, billCalc, bahtText};')();

test('ส่วนลดท้ายบิล: ครึ่งสตางค์ปัดขึ้น (100.50 × 1% = 1.01)', ()=>{
  const t=billCalc({items:[{qty:1,price:100.5,disc:0}], discount_pct:1, vat_mode:'none'});
  assert.strictEqual(t.disc, 1.01); assert.strictEqual(t.total, 99.49);
});
test('r2 ตรงกับการปัดแบบเลขจำนวนเต็ม ทุกยอด × ทุก % ส่วนลด', ()=>{
  for(const pct of [1,2.5,3,5,7,10,12.5,15]) for(let c=1;c<=200000;c+=3){
    const exact=Math.floor((Math.round(c*pct*10)+500)/1000);
    assert.strictEqual(Math.round(r2(c/100*pct/100)*100), exact, c/100+' × '+pct+'%');
  }
});
test('VAT: รวมใน / แยกนอก / ไม่มี', ()=>{
  const it=[{qty:3,price:107,disc:0}];
  assert.deepStrictEqual(billCalc({items:it, vat_mode:'incl'}), {lines:[321], sub:321, disc:0, before:300, vat:21, total:321});
  assert.deepStrictEqual(billCalc({items:it, vat_mode:'excl'}), {lines:[321], sub:321, disc:0, before:321, vat:22.47, total:343.47});
  assert.deepStrictEqual(billCalc({items:it, vat_mode:'none'}), {lines:[321], sub:321, disc:0, before:321, vat:0, total:321});
});
test('จำนวนเงินเป็นตัวอักษร', ()=>{
  assert.strictEqual(bahtText(71986), 'เจ็ดหมื่นหนึ่งพันเก้าร้อยแปดสิบหกบาทถ้วน');
  assert.strictEqual(bahtText(21.5), 'ยี่สิบเอ็ดบาทห้าสิบสตางค์');
  assert.strictEqual(bahtText(1000001.01), 'หนึ่งล้านเอ็ดบาทหนึ่งสตางค์');
  assert.strictEqual(bahtText(0), 'ศูนย์บาทถ้วน');
});
