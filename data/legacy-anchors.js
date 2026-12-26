// V2.1 (8200f8c) → V2.2: only changed blocks, keyed by canonical record and block.
// into: an old section vanished. Map its heading to ONE new section; the following
// numbers are the new paragraph indices for old p0, p1, ... in order.
// within: the section survived. Its first number is the new paragraph count
// (including full-only paragraphs); only a known 2.1 record may move a live ID.
// Matched by the original text, card numbers and topic. When passages were split
// or condensed the destination is the closest passage, not a pixel-level offset.
(() => {
  'use strict';
  const into=(section,...paragraphs)=>({section,count:0,paragraphs});
  const within=(count,...paragraphs)=>({count,paragraphs});
  const changes={
    'c1-bio-055:b0':{proto:within(2,1), card0:into('body',0,0,0,1), card1:into('proto',0,1,0), card2:into('adapt',0)},
    'c1-bio-060:b0':{card0:into('body',0,0,1), card1:into('proto',0,1), card2:into('adapt',0)},
    'c1-bio-062:b0':{body:within(3,0,1,1,1,1,2,2), card0:into('body',0,1,1,1,2,1), card1:into('proto',0,1,0), card2:into('adapt',0)},
    'c1-bio-064:b0':{card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c1-bio-065:b0':{card1:into('proto',0,1), card2:into('adapt',0)},
    'c1-bio-066:b0':{card1:into('proto',0,2,2), card2:into('adapt',0)},
    'c1-bio-067:b0':{card0:within(3,0,0,1,2), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c1-lore-7_2:b0':{card0:into('body',1), card1:into('proto',1,2), card2:into('adapt',0)},
    'c1-lore-7_5:b0':{proto:within(5,1), card0:into('body',1,2,2,2,2,2,2), card1:into('proto',0,4,1,2), card2:into('adapt',0,1)},
    'c1-lore-8_2:b0':{body:within(5,0,2,3,4), adapt:within(2,1), card0:into('body',1), card1:into('proto',1,1,2), card2:into('adapt',0)},
    'c1-lore-8_3:b0':{body:within(5,0,1,3,4), card0:into('body',0,2,2,1,2,2,2), card1:into('proto',0,0,2,2), card2:into('adapt',0,0)},
    'c1-lore-8_4:b0':{card0:into('body',0,1), card1:into('proto',0,0,1,1), card2:into('adapt',0,1)},
    'c1-lore-8_5:b0':{body:within(4,1,3), proto:within(4,1), card0:into('body',0,1,1,1,2), card1:into('proto',0,0,1,1,1,2,2), card2:into('adapt',1,0,1)},
    'c1-lore-8_6:b0':{card0:into('body',1,1,1,1), card1:into('proto',2,3,4), card2:into('adapt',0)},
    'c2-bio-060:b0':{card0:into('body',0), card1:into('proto',0,1), card2:into('adapt',0)},
    'c2-bio-063:b0':{card0:into('body',0,1,0,1,1,1,0,2), card1:into('proto',1,2,3), card2:into('adapt',1)},
    'c2-bio-064:b0':{card0:within(3,0,1,1,2,2), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c2-bio-065:b0':{card0:within(3,0,1,1,1,2), card1:into('proto',0,1,2,3), card2:into('adapt',0)},
    'c2-bio-066:b0':{card0:within(3,0,1,1,1,2,2), card1:into('proto',0,1,2), card2:into('adapt',1)},
    'c2-bio-067:b0':{card0:into('body',2,2), card1:into('proto',1,2), card2:into('adapt',1)},
    'c2-lore-7_2:b0':{body:within(4,0,1,3), card0:into('body',2,2,2), card1:into('proto',2,3), card2:into('adapt',1)},
    'c2-lore-7_3:b0':{card0:into('body',0,0,0,1,1,0,0,0), card1:into('proto',0,0,0,0,0,1,1,2,3), card2:into('adapt',0)},
    'c2-lore-7_6:b0':{body:within(4,0,0), card0:into('body',1,1,1,2,2,2,2,3,3,3), card1:into('proto',0,0,1,1,2,2), card2:into('adapt',0,1,1)},
    'c2-lore-8_1:b0':{card0:into('body',0,0,0,2,2), card1:into('proto',0,0,1,1), card2:into('adapt',0,1)},
    'c2-lore-8_2:b0':{body:within(4,2,3), proto:within(3,1), adapt:within(2,1), card0:into('body',0,0,0,0,1,2,3,3,3,3,3,3,3,3), card1:into('proto',0,0,1,1,2,2), card2:into('adapt',0,1)},
    'c2-lore-8_4:b0':{card0:into('body',0,0), card1:into('proto',0,1), card2:into('adapt',0)},
    'c2-lore-8_5:b0':{body:within(2,0,0), card0:into('body',0,1), card1:into('proto',1,0,2), card2:into('adapt',0)},
    'c2-lore-8_6:b0':{body:within(3,0,2), card0:into('body',0,1,1), card1:into('proto',0,0,1,1), card2:into('adapt',0,1)},
    'c2-lore-9_2:b0':{card0:into('body',1,2,2,2,2), card1:into('proto',0,2), card2:into('adapt',0)},
    'c3-bio-034:b0':{card0:into('body',0,4,2,0), card1:into('proto',1,1,2), card2:into('adapt',0)},
    'c3-bio-039:b0':{card0:within(2,0,0,0,1,1,1), card1:into('proto',0,1,1,1,0,2,3,3), card2:into('adapt',0,1)},
    'c3-bio-042:b0':{card0:into('body',0,2,4), card1:into('proto',1,0,2), card2:into('adapt',0)},
    'c3-bio-045:b0':{card0:within(4,0,0,0,1,1,1,2,3,3,3,3,3), card1:into('proto',0,1,1,2,2,1,3,3,3), card2:into('adapt',0,0,1)},
    'c3-bio-046:b0':{card0:within(3,0,0,0,0,1,1,1,1,2,2,2,2), card1:into('proto',0,0,1,1,2,2,3,3), card2:into('adapt',0,0,1)},
    'c3-bio-047:b0':{proto:within(4,1), card0:within(4,0,0,0,1,1,2,2,2,3), card1:into('proto',0,2,3,0,1), card2:into('adapt',0,1)},
    'c3-bio-050:b0':{body:within(6,0,1,2,3,5), card0:into('body',3,3,4,4), card1:into('proto',1,1,2), card2:into('adapt',0)},
    'c3-lore-7_1:b0':{card0:into('body',2,0,2,2), card1:into('proto',1,2,3), card2:into('adapt',0)},
    'c3-lore-7_6:b0':{card0:into('body',2,2,2), card1:into('proto',2,3,0), card2:into('adapt',1)},
    'c3-lore-7_7:b0':{body:within(4,0,1,3), card0:into('body',2,2,1), card1:into('proto',2,1,1,1), card2:into('adapt',1)},
    'c3-lore-8_4:b0':{card0:into('body',0,2,2,1,1,0,2,0), card1:into('proto',3,0,0,1), card2:into('adapt',0)},
    'c3-lore-8_6:b0':{card0:into('body',0,0,0,1,1,1,2), card1:into('proto',0,0,0,1,2,3), card2:into('adapt',0,1)},
    'c3-lore-8_7:b0':{body:within(3,0,2), card0:into('body',0,0,0,0,0,1,1,1), card1:into('proto',0,0,0,0,0,2,2,3), card2:into('adapt',0,1)},
    'c3-lore-9_3:b0':{card0:into('body',0,0,1,2), card1:into('proto',0,0,0,0,2,3), card2:into('adapt',0)},
    'c3-lore-9_4:b0':{proto:within(4,2), card0:into('body',0,0,0,0), card1:into('proto',0,1,3), card2:into('adapt',0)},
    'c3-lore-9_7:b0':{body:within(3,0,2), card0:into('body',0,0,1,1,1,1,1,1), card1:into('proto',1,2,3), card2:into('adapt',0)},
    'c4-bio-035:b0':{card0:into('body',0,1,2,3,4), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c4-bio-036:b0':{card0:into('body',0,1,2,3,4), card1:into('proto',1,2,3), card2:into('adapt',0)},
    'c4-bio-037:b0':{body:within(4,0,3), proto:within(2,1), card0:into('body',0,1,2,2), card1:into('proto',0,1), card2:into('adapt',0)},
    'c4-bio-040:b0':{body:within(3,0,2), card0:into('body',0,1,1,1,1,1,2), card1:into('proto',0,0,1,2), card2:into('adapt',0)},
    'c4-bio-041:b0':{body:within(5,0,1,3,4), proto:within(3,1), card0:into('body',0,1,2,3,4), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c4-bio-042:b0':{body:within(5,0,1,4), proto:within(3,1), card0:into('body',0,1,2,3), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c4-bio-047:b0':{card0:within(6,0,1,2,3,4,4,4,4,4,5), card1:into('proto',0,1,2,3,3), card2:into('adapt',0,1)},
    'c4-bio-048:b0':{card0:within(6,0,1,1,1,1,1,2,3,3,4,5), card1:into('proto',0,1,1,2,3,3), card2:into('adapt',0,1)},
    'c4-bio-049:b0':{card0:within(4,0,1,2,2,2,2,3), card1:into('proto',0,1,2,3), card2:into('adapt',0)},
    'c4-bio-051:b0':{body:within(4,0,3), proto:within(4,3), card0:into('body',0,1,1,1,2,2), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c4-lore-7_1:b0':{body:within(4,0,1,3), card0:into('body',2,1,2), card1:into('proto',1,1,2), card2:into('adapt',0)},
    'c4-lore-7_2:b0':{body:within(3,0,0), card0:into('body',1,1,2), card1:into('proto',1,0,2), card2:into('adapt',0)},
    'c4-lore-7_5:b0':{card0:into('body',2,0,2,2,2), card1:into('proto',0,1,2), card2:into('adapt',1)},
    'c4-lore-8_1:b0':{body:within(6,1,5), card0:into('body',0,0,1,2,3,4,4,4,5), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c4-lore-8_3:b0':{body:within(4,0,3), card0:into('body',1,1,2,3,3,3,0,0,0), card1:into('proto',1,1,1,2,2,2,0,0), card2:into('adapt',0,0,1)},
    'c4-lore-8_4:b0':{card0:into('body',0,0,0,1,1,1,2,2,2,2,3,3,3), card1:into('proto',0,0,0,1,1,1,2,2,2,3,3), card2:into('adapt',0,0,0,1)},
    'c4-lore-8_5:b0':{body:within(4,0,2), proto:within(3,1), adapt:within(2,1), card0:into('body',0,0,1,2,2,2,2,2), card1:into('proto',0,0,0,1,1,1), card2:into('adapt',0,1)},
    'c4-lore-8_6:b0':{body:within(4,1,3), card0:into('body',0,0,0,0,0,1,1,1,2,2,2,2), card1:into('proto',0,0,0,1,1,1,2,2,2), card2:into('adapt',0,0,1)},
    'c4-lore-8_7:b0':{body:within(3,0,2), proto:within(3,1), card0:into('body',1,1,0,2), card1:into('proto',2,0,2), card2:into('adapt',1)},
    'c4-lore-8_8:b0':{card0:into('body',0,0,1), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c4-lore-9_5:b0':{body:within(3,0,0), card0:into('body',1,1,1,1,1,1,2,2,2,2,2), card1:into('proto',1,1,2), card2:into('adapt',0)},
    'c4-lore-9_6:b0':{body:within(4,0,2,3), adapt:within(2,1), card0:into('body',0,0,0,0,0,1,1,1,1,1,1,1), card1:into('proto',0,0,1,1), card2:into('adapt',0,0)},
    'c5-bio-011:b0':{card0:within(4,0,1,1,2,3), card1:into('proto',1,1,0,2,2), card2:into('adapt',0,1)},
    'c5-bio-041:b0':{card0:into('body',0,0,0,0,0,1,1,1,1), card1:into('proto',1,0,2), card2:into('adapt',0)},
    'c5-bio-042:b0':{card0:into('body',0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1), card1:into('proto',0,0,1,2), card2:into('adapt',0,1)},
    'c5-bio-044:b0':{body:within(4,0,2), card0:into('body',0,1,1,1,2,2,2), card1:into('proto',0,0,0,1,1,2,2), card2:into('adapt',0,0,1)},
    'c5-bio-048:b0':{card0:within(3,0,1,1,2), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c5-bio-049:b0':{card0:within(3,0,1,1,2), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c5-bio-050:b0':{body:within(3,0,2), proto:within(3,2), card0:into('body',0,0,0,1,1,1), card1:into('proto',0,0,1,1), card2:into('adapt',0,1)},
    'c5-bio-057:b0':{proto:within(2,1), card0:into('body',1,1,1), card1:into('proto',0,1), card2:into('adapt',0)},
    'c5-lore-7_1:b0':{card1:into('proto',1,1,0), card2:into('adapt',0)},
    'c5-lore-8_1:b0':{card0:into('body',1), card1:into('proto',0,1), card2:into('adapt',0)},
    'c5-lore-8_2:b0':{body:within(4,2,1), card0:into('body',0,2,2,3), card1:into('proto',0,1,1,2,3,4), card2:into('adapt',0,1)},
    'c5-lore-8_3:b0':{card0:into('body',0,0,1), card1:into('proto',0,1), card2:into('adapt',0)},
    'c5-lore-8_4:b0':{body:within(4,0,2), proto:within(5,2), card0:into('body',0,0,0,1,2,2,2,3,3), card1:into('proto',0,1,1,2,2,2,3,4), card2:into('adapt',0,1)},
    'c5-lore-8_5:b0':{body:within(4,0,2), card0:into('body',0,0,0,1,2,3), card1:into('proto',0,1,0,2,2,3,4,4), card2:into('adapt',0,0,1)},
    'c5-lore-8_6:b0':{body:within(4,0,3), adapt:within(2,1), card0:into('body',0,0,1,2,2,2,3,2), card1:into('proto',0,1,1,2,3,4), card2:into('adapt',0,1)},
    'c5-lore-8_7:b0':{card0:into('body',0,0,0,1), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c5-lore-9_2:b0':{proto:within(3,1), card0:into('body',0,1), card1:into('proto',0,2), card2:into('adapt',0)},
    'c5-lore-9_5:b0':{proto:within(4,2), card0:into('body',1,1,1,1,1,1,1,1), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'c5-lore-9_6:b0':{body:within(3,0,2), card0:into('body',0,0,0,0,1), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'cross-sisyphus@2:b0':{card0:into('body',2,2), card1:into('proto',0,1), card2:into('adapt',0)},
    'cross-nietzschean@2:b0':{card0:within(3,0,1,1,1,2), card1:into('proto',1,2,0), card2:into('adapt',0)},
    'cross-mazey@5:b0':{card0:into('body',0,0,2), card1:into('proto',0,1), card2:into('adapt',0)},
    'cross-dahaka@4:b0':{proto:within(3,1), card0:within(3,0,1,1,1,1,2), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'cross-poseidon@5:b0':{card1:into('proto',1,2,2), card2:into('adapt',0)},
    'cross-helios@3:b0':{card0:within(3,0,0,1,2), card1:into('proto',0,1), card2:into('adapt',0)},
    'cross-trismegistus@2:b0':{card0:into('body',0), card1:into('proto',0,1), card2:into('adapt',0)},
    'cross-argo-nemesis@4:b0':{card0:into('body',0,0,0,1,1,2), card1:into('proto',0,0,0,1,1,1), card2:into('adapt',0,1)},
    'cross-gaia@5:b0':{body:within(2,0,0), proto:within(3,1), card0:into('body',1,1,1,0), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'cross-olympians@1:b0':{body:within(3,1,2), card0:into('body',0,0,0), card1:into('proto',0,1,2), card2:into('adapt',0)},
    'cross-olympians@2:b0':{body:within(3,1,2), card0:into('body',0), card1:into('proto',0,1,1), card2:into('adapt',0)},
    'cross-sisyphus@master:b0':{card0:into('body',1,1), card1:into('proto',0,1), card2:into('adapt',1)},
    'cross-nietzschean@master:b0':{card0:within(3,0,1,1,1,2), card1:into('proto',1,2,2), card2:into('adapt',0)},
    'cross-mazey@master:b0':{body:within(4,0,2,3,1), card0:into('body',3,3,3), card1:into('proto',0,1), card2:into('adapt',0)},
    'cross-dahaka@master:b0':{card0:within(3,0,1,1,1,1,2), card1:into('proto',1,0,2), card2:into('adapt',0)},
    'cross-poseidon@master:b0':{card1:into('proto',1,2,2), card2:into('adapt',0)},
    'cross-helios@master:b0':{card0:within(3,0,0,1,2), card1:into('proto',0,1), card2:into('adapt',0)},
    'cross-trismegistus@master:b0':{proto:within(2,1), card0:into('body',0), card1:into('proto',0,0), card2:into('adapt',0)},
    'cross-argo-nemesis@master:b1':{card0:into('body',1,1,1,2,2,2), card1:into('proto',0,0,0,1,1,1), card2:into('adapt',0,0)},
    'cross-gaia@master:b0':{card0:into('body',1,1,1,1), card1:into('proto',0,1,1), card2:into('adapt',0)},
    'cross-olympians@master:b0':{body:within(3,0,2), card0:into('body',0,0,0), card1:into('proto',0,0,0), card2:into('adapt',0), card3:into('body',1), card4:into('proto',1,1,1), card5:into('adapt',0)},
  };

  // V2.5 → V2.6: only missing IDs may move without a paragraph fingerprint.
  // A few live IDs were reused: v2.5 and v2.6 both wrote revision 23.
  const droppedEnds={
    'c4-anth-002':5,'c4-anth-005':8,'c4-anth-007':11,'c4-anth-013':12,
    'c4-anth-030':9,'c4-anth-034':12,'c5-anth-035':4
  };
  const moved={
    'c4-anth-034':{'quote-vqdqbu':'b0-quote-p9','quote-cw5gi2':'b0-quote-p10'},
    'cross-absent-dead@master':{'body-1d1dq12':'b0-body-p7','body-n3o9k5':'b0-body-p8'},
    'c5-card-026':{'card1-1op5y1v':'b0-card1-p0'}
  };
  window.archiveLegacyAnchor=function(ref,anchor,version=0,place=''){
    if(typeof anchor!=='string')return '';
    if(typeof ref!=='string')return anchor;
    if(version<27){
      const end=Object.hasOwn(droppedEnds,ref)&&droppedEnds[ref];
      if(end&&anchor==='b0-quote-p'+end)return 'b0-quote-p'+(end-1);
      if((ref==='c1-bio-048'||ref==='cross-polyphemos@1')&&anchor==='b0-meta-p4')return 'b0-meta-p3';
      if(ref==='c5-card-026'&&/^b0-card1-p[234]$/.test(anchor))return 'b0-card1-p0';
      if(place&&Object.hasOwn(moved,ref)&&Object.hasOwn(moved[ref],place))return moved[ref][place];
    }
    if(version!==21&&version!==0)return anchor;
    const match=/^(v([1-5])-)?(b\d+)-(body|proto|adapt|card\d+)(?:-p(0|[1-9]\d*))?$/.exec(anchor);
    if(!match)return anchor;
    const [,prefix='',cycle,block,key,index]=match;
    if(cycle){
      if(!ref.endsWith('@through'))return anchor;
      ref=ref.slice(0,-'through'.length)+cycle;
    }
    const change=changes[ref+':'+block]?.[key];
    if(!change)return anchor;
    const heading=prefix+block+'-'+(change.section||key);
    if(index===undefined)return heading;
    if(version===0&&Number(index)<change.count)return anchor;
    const target=change.paragraphs[index];
    return target===undefined?anchor:heading+'-p'+target;
  };

  // Keep an old bookmark usable without displaying a replacement as the
  // original. These notices are resolved on demand, never indexed as plates.
  function withdrawn(id,caption,filename){
    const title='已撤图 · '+caption;
    const note='这张图片已从图录中撤下。旧链接和收藏仍可使用，原图请查看下方的来源页。';
    const raw={titleCn:title,readingTitle:'图录变更',bodyParas:[note],
      sources:[['原图档案 · Wikimedia Commons','https://commons.wikimedia.org/wiki/File:'+filename]]};
    return Object.freeze({id,title,kind:'lore',cycle:0,en:'',images:[],blocks:[raw],
      raw,lines:[title,note],blob:(title+' '+note).toLowerCase()});
  }
  window.archiveRetiredPlates=Object.freeze(Object.fromEntries([
    withdrawn('plate-mentor_greek_sage','雅典国家考古博物馆的石雕头像',
      'Ancient_Greece_Marble_Statue_Heads-_R-_Bust_of_the_Epidaurus_Philosopher_Type,_found_in_Sanctuary_of_Asklepios_in_Epidauros,_270-280_AD.jpg'),
    withdrawn('plate-faust_delacroix','让-保罗·洛朗《浮士德博士》',
      'Jean_Paul_Laurens_-_Dr._Fausto.jpg')
  ].map(d=>[d.id,d])));
})();
