/* kārigaṛ — game data.
   Edit this file to change crafts, materials and special cards.
   Placeholder text marked "Coming soon" is waiting for verified research.
   Material lists are stand-ins until research confirms them. Each craft appears twice in the craft deck;
   each material's deck count is (copies needed across all craft cards) + 1. */
const MATS={wool:{n:'Wool',c:'#DF440C'},felt:{n:'Felt',c:'#BC4E90'},thread:{n:'Thread',c:'#238B23'},silk:{n:'Silk thread',c:'#7E5930'},mulmul:{n:'Mulmul',c:'#B13BCE'},khadar:{n:'Khadar',c:'#648547'},cotton:{n:'Cotton',c:'#104134'},indigo:{n:'Indigo',c:'#091DA5'},block:{n:'Wood block',c:'#0E3B62'},copper:{n:'Copper',c:'#880707'},charcoal:{n:'Charcoal',c:'#41102E'},quartz:{n:'Quartz',c:'#6E6E74'},glass:{n:'Powdered glass',c:'#078888'},cobalt:{n:'Cobalt',c:'#0C7CDF'},leather:{n:'Leather',c:'#4E1304'},wood:{n:'Wood',c:'#887707'},paint:{n:'Paint',c:'#E0295A'},dye:{n:'Natural dye',c:'#59307E'}};
const RES_COUNTS={wool:9,felt:3,thread:7,silk:13,mulmul:3,khadar:5,cotton:5,indigo:5,block:3,copper:7,charcoal:3,quartz:5,glass:3,cobalt:3,leather:5,wood:7,paint:5,dye:3};
const CRAFTS={
 paabu:{name:'Paabu Boots',region:'Ladakh, India',panel:'#D7273B',coins:5,need:{wool:2,felt:1,thread:1}},
 chamba:{name:'Chamba Rumaal',region:'Chamba, India',panel:'#EBC24A',coins:6,need:{silk:2,mulmul:1,khadar:1}},
 ajrakh:{name:'Ajrakh Print',region:'Kutch, India',panel:'#977AFE',coins:5,need:{cotton:1,indigo:2,block:1}},
 taamba:{name:'Taamba Copperware',region:'Pune, India',panel:'#F16A48',coins:6,need:{copper:3,charcoal:1}},
 bluepottery:{name:'Blue Pottery',region:'Jaipur, India',panel:'#9BBCFF',coins:6,need:{quartz:2,glass:1,cobalt:1}},
 mojari:{name:'Mojari',region:'Jodhpur, India',panel:'#9B7741',coins:5,need:{leather:2,thread:1,silk:1}},
 kathputli:{name:'Kathputli',region:'Jaipur, India',panel:'#2F933C',coins:6,need:{wood:1,cotton:1,paint:1,thread:1}},
 kaleen:{name:'Kaleen',region:'Kashmir, India',panel:'#B97A8C',coins:6,need:{wool:2,silk:1,dye:1}},
 woodcarving:{name:'Wood Carving',region:'Ladakh, India',panel:'#BFA27A',coins:5,need:{wood:2,paint:1}},
 phulkari:{name:'Phulkari',region:'Patiala, India',panel:'#F0A868',coins:5,need:{khadar:1,silk:2}}};
const INFO=['What it is','How it’s made','Who makes it','Their story','Where to find it'];
const SPECIALS={
 flood:{name:'Monsoon Flood',kind:'d',eff:'Lose half your resource cards, rounded down.',art:'a flooded workshop',fact:'Kerala’s 2018 floods wrecked 273 handlooms in the weaving town of Chendamangalam.'},
 middleman:{name:'The Middleman',kind:'d',eff:'Give 2 resource cards of your choice to the next player.',art:'a middleman taking a cut',fact:'A Banarasi weaver can get as little as ₹2,000–3,000 of a sari that sells for ₹40,000.'},
 factory:{name:'Factory Copy',kind:'d',eff:'Everyone loses 1 resource card.',art:'a stack of cheap copies',fact:'In Varanasi, weavers estimate only about a quarter of silk weaving is still done by hand; power looms took the rest.'},
 shortage:{name:'Material Shortage',kind:'d',eff:'Name a material. Everyone discards all cards of that type.',art:'an empty market stall',fact:'Iron-heavy groundwater after the 2001 earthquake pushed Ajrakh printers to build a new village, Ajrakhpur.'},
 apprentice:{name:'Apprentice Leaves',kind:'d',eff:'Choose one unfinished craft. It fades and costs you 2 coins.',art:'an apprentice walking away',fact:'India lost about 8 lakh handloom workers in a decade: 43.3 lakh in 2009–10, 35.2 lakh in 2019–20.'},
 family:{name:'Family Hands',kind:'h',eff:'Draw 3 resource cards and keep 2.',art:'family working together',fact:'Over 72% of India’s handloom workers are women, mostly weaving at home in rural households.'},
 master:{name:'Master’s Guidance',kind:'h',eff:'Take any one card from either discard pile.',art:'a master teaching',fact:'Some Ajrakh block printers in Kutch are tenth-generation artisans; the craft passes from father to child.'},
 gi:{name:'GI Tag',kind:'h',eff:'Keep this. It blocks the next disruption that hits you.',art:'a GI certificate',fact:'Pochampally Ikat became India’s first textile with a GI tag, in December 2004.'}};
const PCOL=['#D98A9A','#C9932A','#9AA6DE','#A3B06A'];
const FADE=2;

/* kārigar avatars players can pick on the setup screen */
const AVATARS=[{id:'carver',n:'Wood carver'},{id:'elder',n:'Master craftsman'},{id:'embroiderer',n:'Embroiderer'},{id:'printer',n:'Block printer'}];

/* craft-complete screen: one short line per tab — What it is · How it's made · Who makes it · Their story · Where to find it */
const CRAFTINFO={
 paabu:['Ladakh’s traditional knee-high winter boots, built to keep feet safe from frostbite.',
  'Layers of felted wool and hessian are stitched into the shoe, topped with tie-dyed wool and set on a leather sole.',
  'Ladakhi families and village shoemakers, who also teach the craft in Leh’s craft schools.',
  'Ladakhis once wore yak-wool Pabu; today cheap factory shoes are replacing them in most homes.',
  'The District Handicrafts Centre in Leh, and craft fairs across Ladakh.'],
 chamba:['A square of fine cloth embroidered like a Pahari miniature painting, once given as a ceremonial gift.',
  'A painter draws the scene; the embroiderer fills it with untwisted silk in do-rukha, a double satin stitch that looks the same on both sides.',
  'Women of Chamba in Himachal Pradesh, working with local miniature painters.',
  'It grew under the Chamba kings in the 1700s, nearly vanished, and was revived; it got a GI tag in 2007.',
  'Workshops in Chamba town, and the historic rumals at Chamba’s Bhuri Singh Museum.'],
 ajrakh:['A deep red and indigo cloth printed with geometric stars, worn by Kutch’s herders as turbans and shawls.',
  'Cotton is printed with carved wooden blocks and natural dyes, then washed and dyed again over many days.',
  'Khatri families, who moved from Sindh to Kutch in the 16th century.',
  'When their village’s water turned iron-heavy after the 2001 earthquake, printers built a new village: Ajrakhpur.',
  'Ajrakhpur and Dhamadka near Bhuj, Gujarat.'],
 taamba:['Hand-hammered copper pots, water heaters and vessels from Pune.',
  'Copper sheets are beaten by hand, mathar kaam, which makes the metal stronger and gives it its dimpled shine.',
  'The Tambat coppersmiths of the Tvashta Kasar community.',
  'They came to Pune in the 1700s to serve the Peshwas; elders now worry theirs may be the last generation.',
  'Tambat Ali, the coppersmiths’ lane in Kasba Peth, Pune.'],
 bluepottery:['Jaipur’s cobalt-blue painted pottery, with roots in Persian glazework.',
  'No clay at all: the body is quartz powder, powdered glass, Multani mitti, borax and gum, fired at a low heat.',
  'A small community of Jaipur studios, many trained in the line of Kripal Singh Shekhawat.',
  'It nearly disappeared by the 1950s until Shekhawat revived it, with support from Kamaladevi Chattopadhyay.',
  'Studios in and around Jaipur, Rajasthan, including Kripal Kumbh.'],
 mojari:['Pointed leather slip-on shoes from Rajasthan, often embroidered.',
  'The leather is cut and stitched by hand, and the upper is decorated with thread, beads or mirror work.',
  'Families of leatherworkers in Jodhpur, with women often doing the embroidery.',
  'Once royal court wear, mojaris are now worn at weddings and festivals across India.',
  'The old-city markets of Jodhpur, Rajasthan.'],
 kathputli:['Rajasthan’s wooden string puppets, dressed in bright fabric and dancing to folk music.',
  'The head and body are carved from wood and painted, then dressed and strung for a puppeteer’s fingers.',
  'The Bhat community, who carve the puppets and perform the shows.',
  'Bhat puppeteers travelled from village to village telling old legends; many now perform for tourists.',
  'Jaipur’s craft markets, and puppeteer families in Rajasthan and Delhi.'],
 kaleen:['Kashmir’s hand-knotted wool and silk carpets, some with hundreds of knots per square inch.',
  'Weavers tie each knot by hand, following talim, a coded script that tells them every colour.',
  'Weaving families across the Kashmir valley, often two people to one loom.',
  'Sultan Zain-ul-Abidin brought the craft from Persia in the 15th century; a big carpet can take months.',
  'Carpet workshops in Srinagar and across Kashmir.'],
 woodcarving:['Ladakh Shingskos: carved and painted wood on homes, monasteries and low choktse tables.',
  'Walnut, willow and apricot wood are carved with chisels, then often painted in bright Buddhist colours.',
  'Carvers in villages around Leh, such as Shey and Choglamsar.',
  'Practised for about 600 years, it became Ladakh’s first handicraft with a GI tag in 2022.',
  'Workshops in Shey and Choglamsar, and the District Handicrafts Centre in Leh.'],
 phulkari:['Punjab’s “flower work”: shawls covered in bright silk embroidery.',
  'Untwisted silk thread is darned from the back of coarse khaddar cloth, so the pattern blooms on the front.',
  'Women of Punjab, traditionally embroidering for their daughters’ weddings.',
  'A grandmother often began a bagh phulkari at a girl’s birth, to finish by her wedding.',
  'Patiala’s old bazaars, Punjab.']
};
