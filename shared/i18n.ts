// Bilingual strings for the citizen app (ported verbatim from the mockup).
import type { Lang } from './types';

export const I18N: Record<Lang, Record<string, string>> = {
  en: {
    menu: 'Menu', sendPhoto: 'Send tree photo', photoQ: 'Tree photo', photoLater: 'You can send a photo of your tree here once it is planted.', deptLogin: 'Department login', choices: 'Trees you can plant', seeAll: 'Apply', otherLang: 'हिन्दी में देखें',
    appName: 'Harihar Raipur', hello: 'Namaste', tag: 'Plant a tree near your home. The Forest Department plans it, plants it and helps you grow it.',
    nav_home: 'Home', nav_apply: 'Apply', nav_trees: 'My trees', nav_help: 'Help',
    win: 'Next planting window', applyBy: 'Apply by', daysLeft: 'days left', allYear: 'Applications open all year', applyCta: 'Apply for a tree',
    s_planted_c: 'Trees planted in Raipur', s_reqs: 'Requests this season', s_mine: 'Your trees', s_myreqs: 'Your applications', s_city: 'All of Raipur: trees planted {n}, applications this season {m}',
    how: 'How it works', how1: 'You apply with the spot and the trees you want.', how2: 'Van Vibhag maps every request and plans the planting.', how3: 'Pits are dug and trees planted in January or July.', how4: 'You send growth photos and ask for help when a tree needs it.',
    nudgeT: 'needs an update', nudgeB: 'Last update was {n} days ago. Add a photo and the height.',
    st1: 'Where', st2: 'Tree', st3: 'You', locality: 'Locality or colony', choose: 'Choose', landmark: 'Landmark or address', landmarkPh: 'e.g. Park in front of my house', siteType: 'Type of place', space: 'Space available', pinHint: 'Tap the map to mark the exact public spot near you.', pinSet: 'Spot marked on the map.',
    cont: 'Continue', back: 'Back', submit: 'Submit application', pickTrees: 'Choose your tree', spacing: 'Keep {n} m apart', bigWarn: 'Large tree. Needs open space away from buildings.', total: 'Total', maxFor: 'max for your space',
    yourName: 'Your name', phone: 'Mobile number', commit: 'I will water and look after these trees for the first 2 years.', summary: 'Your request',
    err_loc: 'Choose your locality and describe the public place.', err_village: 'Choose the block, then write the village, gram panchayat and public place.', err_pin: 'Mark the spot: use your current location or tap the map.',
    a_city: 'City', a_district: 'Village', block: 'Block', village: 'Village', panchayat: 'Gram panchayat',
    savedT: 'Saved on this phone', savedB: 'No internet right now. It will be sent when the connection returns and you open the app.', pendingN: '{n} application(s) waiting to be sent', offlineB: 'No internet. Showing what was saved on this phone.', sendNow: 'Send now', err_site: 'Choose the type of place and the space available.', err_trees: 'Choose a tree.', err_cap: 'That is more trees than the space can take. Reduce the number or choose more space.', err_name: 'Enter your name.', err_phone: 'Enter a 10 digit mobile number.', err_commit: 'Please confirm you will look after the trees.', err_h: 'Enter the height in cm, for example 120.',
    done: 'Application received', doneNo: 'Application number', doneWin: 'Planting window', next: 'What happens next', n1: 'Van Vibhag reviews your request.', n2: 'Pits are dug a few weeks before planting.', n3: 'Trees are planted in the window above. You will see updates here.', track: 'Track my application', another: 'Apply for another spot',
    myApps: 'My applications', myTrees: 'My planted trees', noApps: 'No applications yet.', noTrees: 'Your trees will appear here after planting.', ageT: '{n} days old', height: 'Height', lastUpd: 'Last update', never: 'none yet', treesU: 'trees',
    addUpd: 'Add growth update', askHelp: 'Ask for help', heightCm: 'Height now (cm)', howLooks: 'How does it look?', note: 'Note (optional)', addPhoto: 'Add photo', save: 'Save update', cancel: 'Cancel', saved: 'Update saved',
    helpWhat: 'What does the tree need?', sendHelp: 'Send request', helpSent: 'Request sent to Van Vibhag', myHelp: 'My help requests', noHelp: 'No help requests yet. Open a tree under My trees and tap Ask for help.', windowL: 'Planting window',
    s_received: 'Received', s_approved: 'Approved', s_pit_dug: 'Pit dug', s_planted: 'Planted', s_rejected: 'Not possible',
    c_thriving: 'Thriving', c_ok: 'Fine', c_stressed: 'Leaves yellow or drooping', c_dying: 'Drying up', c_dead: 'Dead', c_silent: 'Update due',
    h_water: 'Needs water', h_manure: 'Needs manure', h_guard: 'Tree guard broken', h_pest: 'Pests or disease', h_leaning: 'Leaning or fallen', h_replace: 'Replace a dead sapling', h_stake: 'Support or staking', h_other: 'Something else',
    helpTitle: 'Get help for your trees', helpSub: 'Choose what the tree needs. A crew is assigned and you can follow the progress here.', helpStep1: '1. What does the tree need?', helpStep2: '2. Which tree?', helpStep3: '3. Details', crewDoes: 'The crew will', whileWait: 'While you wait', response: 'Usually within {n} days', response1: 'Usually within 1 day', respNext: 'Added to the next planting window', respShortNext: 'Next window', daysS: 'days',
    urgent: 'This is urgent (animals, falling tree, spreading pests)', contactPh: 'Phone number for the crew to call', noTreesHelp: 'You need a planted tree to ask for help. Apply for a tree first.', err_htype: 'Choose what the tree needs.', err_tree: 'Select the tree.', hsent: 'Sent', crewL: 'Crew', ref: 'Reference',
    hd_water: 'Soil is dry, leaves are drooping, or there is no water point nearby.', hp_water: 'Watering is the citizen’s responsibility. The department advises on watering; no tanker is sent.', ht_water: 'Water slowly at the base, about 20 litres every 2 to 3 days, early morning or evening.',
    hd_manure: 'Growth is slow or the leaves look pale.', hp_manure: 'A manure vehicle comes to your zone once a month; collect and apply it then.', ht_manure: 'Spread dry leaves around the base as mulch, not touching the trunk.',
    hd_guard: 'Guard is bent, broken or missing and animals can reach the tree.', hp_guard: 'The guard is repaired or replaced.', ht_guard: 'Tie thorny branches around the tree until the crew arrives.',
    hd_pest: 'Insects, white patches, holes in leaves or sticky leaves.', hp_pest: 'The plant protection crew inspects and treats the tree.', ht_pest: 'Do not spray anything yourself. Take a clear photo of the affected leaves.',
    hd_leaning: 'The tree is tilted or uprooted, or a branch has broken.', hp_leaning: 'The crew straightens, supports or prunes the tree.', ht_leaning: 'Keep people and animals away. Do not pull the tree upright yourself.',
    hd_replace: 'The sapling has died and the spot is still free.', hp_replace: 'A new sapling is added to the next planting window.', ht_replace: 'Leave the guard and the pit as they are.',
    hd_stake: 'A young tree bends in the wind or its stake has rotted.', hp_stake: 'A new stake and ties are fitted.', ht_stake: 'Loosen any tight ties so they do not cut the stem.',
    hd_other: 'Anything else, such as a dispute, encroachment or a question.', hp_other: 'A Van Vibhag officer calls you back.', ht_other: 'Describe it in the note and keep your phone reachable.',
    hs_open: 'Waiting', hs_assigned: 'Team assigned', hs_resolved: 'Done',
  },
  hi: {
    menu: 'मेनू', sendPhoto: 'पेड़ की फोटो भेजें', photoQ: 'पेड़ की फोटो', photoLater: 'पेड़ लगने के बाद आप यहीं से उसकी फोटो भेज सकेंगे।', deptLogin: 'विभाग लॉगिन', choices: 'आप ये पेड़ लगवा सकते हैं', seeAll: 'आवेदन करें', otherLang: 'View in English',
    appName: 'हरिहर रायपुर', hello: 'नमस्ते', tag: 'अपने घर के पास पेड़ लगवाएँ। वन विभाग योजना बनाकर पौधारोपण करेगा और पेड़ बढ़ने में मदद करेगा।',
    nav_home: 'होम', nav_apply: 'आवेदन', nav_trees: 'मेरे पेड़', nav_help: 'मदद',
    win: 'अगला पौधारोपण समय', applyBy: 'आवेदन की अंतिम तिथि', daysLeft: 'दिन शेष', allYear: 'आवेदन पूरे वर्ष', applyCta: 'पेड़ के लिए आवेदन करें',
    s_planted_c: 'रायपुर में लगे पेड़', s_reqs: 'इस सीज़न के आवेदन', s_mine: 'आपके पेड़', s_myreqs: 'आपके आवेदन', s_city: 'पूरे रायपुर में: लगे पेड़ {n}, इस सीज़न के आवेदन {m}',
    how: 'यह कैसे काम करता है', how1: 'आप जगह और पसंद के पेड़ बताकर आवेदन करते हैं।', how2: 'वन विभाग सभी आवेदनों को नक्शे पर देखकर योजना बनाता है।', how3: 'जनवरी या जुलाई में गड्ढे खोदकर पेड़ लगाए जाते हैं।', how4: 'आप बढ़त की फोटो भेजते हैं और ज़रूरत पर मदद माँगते हैं।',
    nudgeT: 'का अपडेट बाकी है', nudgeB: 'पिछला अपडेट {n} दिन पहले था। फोटो और ऊँचाई जोड़ें।',
    st1: 'जगह', st2: 'पेड़', st3: 'आप', locality: 'मोहल्ला या कॉलोनी', choose: 'चुनें', landmark: 'पता या पहचान', landmarkPh: 'जैसे: मेरे घर के सामने का पार्क', siteType: 'जगह का प्रकार', space: 'उपलब्ध जगह', pinHint: 'अपने पास के सार्वजनिक स्थान को नक्शे पर टैप करें।', pinSet: 'नक्शे पर जगह चिह्नित हो गई।',
    cont: 'आगे बढ़ें', back: 'पीछे', submit: 'आवेदन जमा करें', pickTrees: 'अपना पेड़ चुनें', spacing: 'पेड़ों के बीच {n} मी. दूरी', bigWarn: 'बड़ा पेड़। इमारतों से दूर खुली जगह चाहिए।', total: 'कुल', maxFor: 'आपकी जगह के लिए अधिकतम',
    yourName: 'आपका नाम', phone: 'मोबाइल नंबर', commit: 'मैं पहले 2 वर्ष इन पेड़ों को पानी दूँगा/दूँगी और देखभाल करूँगा/करूँगी।', summary: 'आपका अनुरोध',
    err_loc: 'मोहल्ला चुनें और सार्वजनिक स्थान का पता लिखें।', err_village: 'विकासखंड चुनें, फिर गाँव, ग्राम पंचायत और सार्वजनिक स्थान लिखें।', err_pin: 'जगह चिह्नित करें: अपनी वर्तमान जगह चुनें या नक्शे पर टैप करें।',
    a_city: 'शहर', a_district: 'गाँव', block: 'विकासखंड', village: 'गाँव', panchayat: 'ग्राम पंचायत',
    savedT: 'फ़ोन में सहेज लिया गया', savedB: 'अभी इंटरनेट नहीं है। कनेक्शन आने पर ऐप खुलते ही आवेदन भेज दिया जाएगा।', pendingN: '{n} आवेदन भेजे जाने बाकी', offlineB: 'इंटरनेट नहीं है। फ़ोन में सहेजी जानकारी दिखाई जा रही है।', sendNow: 'अभी भेजें', err_site: 'जगह का प्रकार और उपलब्ध जगह चुनें।', err_trees: 'एक पेड़ चुनें।', err_cap: 'इस जगह के लिए पेड़ ज़्यादा हैं। संख्या घटाएँ या बड़ी जगह चुनें।', err_name: 'अपना नाम लिखें।', err_phone: '10 अंकों का मोबाइल नंबर लिखें।', err_commit: 'कृपया देखभाल की सहमति दें।', err_h: 'ऊँचाई सेमी में लिखें, जैसे 120।',
    done: 'आवेदन प्राप्त हुआ', doneNo: 'आवेदन क्रमांक', doneWin: 'पौधारोपण समय', next: 'आगे क्या होगा', n1: 'वन विभाग आपके आवेदन की जाँच करेगा।', n2: 'रोपण से कुछ सप्ताह पहले गड्ढे खोदे जाएँगे।', n3: 'ऊपर बताए समय में पेड़ लगेंगे। जानकारी आपको यहीं मिलेगी।', track: 'आवेदन की स्थिति देखें', another: 'दूसरी जगह के लिए आवेदन',
    myApps: 'मेरे आवेदन', myTrees: 'मेरे लगाए पेड़', noApps: 'अभी कोई आवेदन नहीं।', noTrees: 'रोपण के बाद आपके पेड़ यहाँ दिखेंगे।', ageT: '{n} दिन का', height: 'ऊँचाई', lastUpd: 'पिछला अपडेट', never: 'अभी नहीं', treesU: 'पेड़',
    addUpd: 'बढ़त की जानकारी जोड़ें', askHelp: 'मदद माँगें', heightCm: 'अभी की ऊँचाई (सेमी)', howLooks: 'पेड़ कैसा दिख रहा है?', note: 'टिप्पणी (वैकल्पिक)', addPhoto: 'फोटो जोड़ें', save: 'अपडेट सहेजें', cancel: 'रद्द करें', saved: 'अपडेट सहेजा गया',
    helpWhat: 'पेड़ को क्या चाहिए?', sendHelp: 'अनुरोध भेजें', helpSent: 'अनुरोध वन विभाग को भेजा गया', myHelp: 'मेरे मदद अनुरोध', noHelp: 'अभी कोई मदद अनुरोध नहीं। "मेरे पेड़" में पेड़ खोलकर "मदद माँगें" दबाएँ।', windowL: 'पौधारोपण समय',
    s_received: 'प्राप्त', s_approved: 'स्वीकृत', s_pit_dug: 'गड्ढा तैयार', s_planted: 'लगाया गया', s_rejected: 'संभव नहीं',
    c_thriving: 'बहुत अच्छा', c_ok: 'ठीक', c_stressed: 'पत्ते पीले या मुरझाए', c_dying: 'सूख रहा है', c_dead: 'सूख गया', c_silent: 'अपडेट बाकी',
    h_water: 'पानी चाहिए', h_manure: 'खाद चाहिए', h_guard: 'ट्री-गार्ड टूटा', h_pest: 'कीड़े या बीमारी', h_leaning: 'झुक गया या गिर गया', h_replace: 'सूखे पौधे की जगह नया पौधा', h_stake: 'सहारा या बल्ली', h_other: 'कुछ और',
    helpTitle: 'अपने पेड़ों के लिए मदद लें', helpSub: 'पेड़ को क्या चाहिए, चुनें। टीम तय होगी और प्रगति आप यहीं देख सकेंगे।', helpStep1: '1. पेड़ को क्या चाहिए?', helpStep2: '2. कौन सा पेड़?', helpStep3: '3. विवरण', crewDoes: 'टीम करेगी', whileWait: 'इंतज़ार के दौरान', response: 'आमतौर पर {n} दिनों में', response1: 'आमतौर पर 1 दिन में', respNext: 'अगले पौधारोपण समय में जोड़ा जाएगा', respShortNext: 'अगली विंडो', daysS: 'दिन',
    urgent: 'यह ज़रूरी है (जानवर, गिरता पेड़, फैलते कीड़े)', contactPh: 'टीम के फ़ोन के लिए नंबर', noTreesHelp: 'मदद माँगने के लिए लगा हुआ पेड़ चाहिए। पहले पेड़ के लिए आवेदन करें।', err_htype: 'पेड़ को क्या चाहिए, यह चुनें।', err_tree: 'पेड़ चुनें।', hsent: 'भेजा गया', crewL: 'टीम', ref: 'संदर्भ क्रमांक',
    hd_water: 'मिट्टी सूखी है, पत्ते मुरझा रहे हैं या पास में पानी का साधन नहीं।', hp_water: 'पानी देना नागरिक की ज़िम्मेदारी है। विभाग सलाह देता है; टैंकर नहीं भेजा जाता।', ht_water: 'सुबह या शाम जड़ के पास धीरे-धीरे पानी दें, हर 2-3 दिन में लगभग 20 लीटर।',
    hd_manure: 'बढ़त धीमी है या पत्ते हल्के पीले हैं।', hp_manure: 'महीने में एक बार ज़ोन में खाद वाहन आता है; तभी लेकर जड़ में डालें।', ht_manure: 'सूखी पत्तियाँ जड़ के आसपास बिछा दें, तने से सटाकर नहीं।',
    hd_guard: 'गार्ड मुड़ा, टूटा या गायब है और जानवर पेड़ तक पहुँच सकते हैं।', hp_guard: 'गार्ड की मरम्मत या नया गार्ड लगेगा।', ht_guard: 'टीम के आने तक पेड़ के चारों ओर कँटीली डालियाँ बाँध दें।',
    hd_pest: 'कीड़े, सफ़ेद धब्बे, पत्तों में छेद या चिपचिपे पत्ते।', hp_pest: 'पौध संरक्षण टीम जाँच कर उपचार करेगी।', ht_pest: 'खुद कोई दवा न छिड़कें। प्रभावित पत्तों की साफ़ फोटो लें।',
    hd_leaning: 'पेड़ झुका है, उखड़ गया है या डाल टूट गई है।', hp_leaning: 'टीम पेड़ को सीधा करेगी, सहारा देगी या छँटाई करेगी।', ht_leaning: 'लोगों और जानवरों को दूर रखें। पेड़ को खुद खींचकर सीधा न करें।',
    hd_replace: 'पौधा सूख गया है और जगह खाली है।', hp_replace: 'अगले पौधारोपण समय में नया पौधा जोड़ा जाएगा।', ht_replace: 'गार्ड और गड्ढे को जैसा है वैसा रहने दें।',
    hd_stake: 'छोटा पेड़ हवा में झुकता है या बल्ली सड़ गई है।', hp_stake: 'नई बल्ली और बंधन लगेंगे।', ht_stake: 'कसे हुए बंधन ढीले कर दें ताकि तना न कटे।',
    hd_other: 'कोई और बात, जैसे विवाद, अतिक्रमण या सवाल।', hp_other: 'वन विभाग का अधिकारी आपको फ़ोन करेगा।', ht_other: 'टिप्पणी में बताएँ और फ़ोन चालू रखें।',
    hs_open: 'प्रतीक्षा में', hs_assigned: 'टीम तय', hs_resolved: 'पूरा हुआ',
  },
};

export function makeT(lang: Lang) {
  return (k: string, n?: number | string): string => {
    const s = (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
    if (n == null) return s;
    // "1 day", not "1 days"
    const text = lang === 'en' && Number(n) === 1 ? s.replace(/\{n\} (day|tree)s/, '{n} $1').replace('application(s)', 'application') : s.replace('application(s)', 'applications');
    return text.replace('{n}', String(n));
  };
}
