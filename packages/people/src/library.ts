// @ts-nocheck
// Copied by tools/sdk/import-people.mjs. Do not edit: change the original and copy it again.
// With parts of three.js (MIT, Copyright 2010-2026 three.js authors) and meshoptimizer's decoder (MIT, Copyright 2016-2026 Arseny Kapoulkine).
/** The people builder's own code. `people.ts` is what a game uses. */
export function makeLibrary(__given) {
var library = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key2 of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key2) && key2 !== except)
          __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // given:three
  var require_three = __commonJS({
    "given:three"(exports, module) {
      module.exports = __given.THREE;
    }
  });

  // given:three/addons/loaders/GLTFLoader.js
  var require_GLTFLoader = __commonJS({
    "given:three/addons/loaders/GLTFLoader.js"(exports, module) {
      module.exports = __given.more;
    }
  });

  // three/examples/jsm/libs/meshopt_decoder.module.js
  var MeshoptDecoder;
  var init_meshopt_decoder_module = __esm({
    "three/examples/jsm/libs/meshopt_decoder.module.js"() {
      MeshoptDecoder = (function() {
        var wasm_base = "b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuixkbeeeddddillviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WboY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbrl79IV9Rbwq:VZkdbk:XYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz:jjjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbh5dnawTmbaxa8Acd4fRbbh5kcbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz:jjjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:kjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q:G:cjbfcj:G:cjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bwar9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfcbaicdfa8J9c8N1:NfghRbbag9cjjjjjw:dg8J9qE86bbarcVfcbaha8J9c8M1:NfghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fcbaha8J9c8N1:NfgiRbbag9cjjjjjw:dg8J9qE86bbarc96fcbaia8J9c8M1:NfgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbw83bwarai8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbaocl4h8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E94aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z:jjjjb8AazazcjdfaAcufad2fadz:jjjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:ysezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:kjjjb8Aav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk:4ioiue99dud99dud99dnaeTmbcbhiabhlindndnal8Uebgv:YgoJ:ji:1Salcof8UebgrciVgw:Y:vgDNJbbbZJbbb:;avcu9kEMgq:lJbbb9p9DTmbaq:Ohkxekcjjjj94hkkalclf8Uebhvalcdf8UebhxalarcefciGcetfak87ebdndnax:YgqaDNJbbbZJbbb:;axcu9kEMgm:lJbbb9p9DTmbam:Ohxxekcjjjj94hxkabaiarciGgkfcd7cetfax87ebdndnav:YgmaDNJbbbZJbbb:;avcu9kEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkalarcufciGcetfav87ebdndnawaw2:ZgPaPMaoaoN:taqaqN:tamamN:tgoJbbbbaoJbbbb9GE:raDNJbbbZMgD:lJbbb9p9DTmbaD:Ohrxekcjjjj94hrkalakcetfar87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk:Tvirud99eudndnadcl9hmbaeTmeindndnabRbbgiabcefgl8Sbbgvabcdfgo8Sbbgrf9R:YJbbuJabcifgwRbbgdce4adVgDcd4aDVgDcl4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax86bbdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao86bbdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai86bbdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad86bbabclfhbaecufgembxdkkaeTmbindndnab8Vebgiabcdfgl8Uebgvabclfgo8Uebgrf9R:YJbFu9habcofgw8Vebgdce4adVgDcd4aDVgDcl4aDVgDcw4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax87ebdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao87ebdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai87ebdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad87ebabcwfhbaecufgembkkk9teiucbcbyd:K:G:cjbgeabcifc98GfgbBd:K:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk83dbcj:Gdk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:K:Gdkl8W:qbb";
        var wasm_simd = "b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuixkbbebeeddddilve9Weeeviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WbwY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbDl79IV9Rbqq:W9Dklbzik94evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaeai86b:q:W:cjbaecitab8Piw83i:q:G:cjbaecefgecjd9hmbkk:JBl8Aud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaialfgxar9RhodnadTgmmbavaoad;8qbbkaicefhPcj;abad9Uc;WFbGcjdadca0EhsdndndnadTmbaoadfhzcbhHinaeaH9nmdaxaP9RaD6miabaHad2fhOaPaDfhAasaeaH9RaHasfae6EgCcsfgocl4cifcd4hXavcj;cbfaoc9WGgQcetfhLavcj;cbfaQci2fhKavcj;cbfaQfhYcbh8Aaoc;ab6hEincbh3dnawTmbaPa8Acd4fRbbh3kcbh5avcj;cbfh8Eindndndndna3a5cet4ciGgoc9:fPdebdkaxaA9RaQ6mwdnaQTmbavcj;cbfa5aQ2faAaQ;8qbbkaAaCfhAxdkaQTmeavcj;cbfa5aQ2fcbaQ;8kbxekaxaA9RaX6moaoclVcbawEhraAaXfhocbhidnaEmbaxao9Rc;Gb6mbcbhlina8EalfhidndndndndndnaAalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiczfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaicafaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaoclffaqRb:q:W:cjbfhoxikaic8Wfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaocwffaqRb:q:W:cjbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitpbi:q:G:cjbaiRb:q:W:cjbgipsaoRbegqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqRb:q:W:cjbfhokalc;abfhialcjefaQ0meaihlaxao9Rc;Fb0mbkkdnaiaQ9pmbaici4hlinaxao9RcK6mwa8EaifhqdndndndndndnaAaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaoclffagRb:q:W:cjbfhoxikaqaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaocwffagRb:q:W:cjbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpkbbahaocdffagRb:q:W:cjbfhokalcdfhlaiczfgiaQ6mbkkaohAaoTmoka8EaQfh8Ea5cefg5cl9hmbkdndndndnawTmbaza8Acd4fRbbglciGPlbedwbkaQTmdavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep9Ta8Fpxeeeeeeeeeeeeeeeegap9op9Hp9rg8Fa8Jp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ugap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp9Ugap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp9Ugap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9AbbbaladfhlaoczfgoaQ6mbxikkaQTmeavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep:nea8Fpxebebebebebebebebgap9op:bep9rg8Fa8Jp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oegap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp:oegap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp:oegap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9AbbbaladfhlaoczfgoaQ6mbxdkkaQTmbcbhocbalcl4gl9Rc8FGhiavcjdfa8Afhrava8Afpbdbhainaravcj;cbfaofpblbg8JaYaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaLaofpblbg8MaKaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Faap9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8LaypmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9AbbbaradfhraoczfgoaQ6mbkka8Aclfg8Aad6mbkdnaCad2goTmbaOavcjdfao;8qbbkdnammbavavcjdfaCcufad2fad;8qbbkaCaHfhHc9:hoaAhPaAmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdasaeao9Raoasfae6Eaofgoae6mbkaial9RhPkcbc99axaP9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbkNsezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk;Toio97eue97aec98Ghedndnadcl9hmbaeTmecbhdinababpbbbgicKp:RecKp:Sep;6eglaicwp:RecKp:Sep;6ealp;Geaiczp:RecKp:Sep;6egvp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgwp9op9rp;Keglpxbb;:9cbb;:9cbb;:9cbb;:9calalp;Meaoaop;Meavaravawp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFbbbFbbbFbbbFbbbp9oaipxbbbFbbbFbbbFbbbFp9op9qalavp;Mearp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaoavp;Mearp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgDaDpbbbgipxbbbbbbFFbbbbbbFFgwp9oabpbbbgoaipmbediwDqkzHOAKY8AEgvczp:Reczp:Sep;6eglaoaipmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eavczp:Sep;6egvp;Gealp;Gep;Kep;Legipxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgqp9op9rp;Keglpxb;:FSb;:FSb;:FSb;:FSalalp;Meaiaip;Meavaravaqp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbp9oaiavp;Mearp;Keczp:Rep9qgialavp;Mearp;KepxFFbbFFbbFFbbFFbbp9oglpmwDKYqk8AExm35Ps8E8Fp9qpkbbabaoawp9oaialpmbezHdiOAlvCXorQLp9qpkbbabcafhbadclfgdae6mbkkk;2ileue97euo97dnaec98GgiTmbcbheinabcKfpx:ji:1S:ji:1S:ji:1S:ji:1SabpbbbglabczfgvpbbbgopmlvorxmPsCXQL358E8Fgrczp:Segwpxibbbibbbibbbibbbp9qp;6egDp;NegqaDaDp;MegDaDp;KealaopmbediwDqkzHOAKY8AEgDczp:Reczp:Sep;6eglalp;MeaDczp:Sep;6egoaop;Mearczp:Reczp:Sep;6egrarp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jep;Mepxbbn0bbn0bbn0bbn0gDp;KepxFFbbFFbbFFbbFFbbgkp9oaqaop;MeaDp;Keczp:Rep9qgoaqalp;MeaDp;Keakp9oaqarp;MeaDp;Keczp:Rep9qgDpmwDKYqk8AExm35Ps8E8Fglp5eawclp:RegqpEi:T:j83ibavalp5baqpEd:T:j83ibabcwfaoaDpmbezHdiOAlvCXorQLgDp5eaqpEe:T:j83ibabaDp5baqpEb:T:j83ibabcafhbaeclfgeai6mbkkkuee97dnadcd4ae2c98GgeTmbcbhdinababpbbbgicwp:Recwp:Sep;6eaicep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbabczfhbadclfgdae6mbkkk:Sodw97euaec98Ghedndnadcl9hmbaeTmecbhdinabpxbbuJbbuJbbuJbbuJabpbbbgicKp:TeglaicYp:Tep9qgvcdp:Teavp9qgvclp:Teavp9qgop;6ep;Negvaicwp:RecKp:SegraipxFbbbFbbbFbbbFbbbgwp9ogDp:Uep;6ep;Mepxbbn0bbn0bbn0bbn0gqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9oavaDarp:Xeaiczp:RecKp:Segip:Uep;6ep;Meaqp;Keawp9op9qavaDaraip:Uep:Xep;6ep;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qavaoalcep:Rep9oalpxebbbebbbebbbebbbp9op9qp;6ep;Meaqp;KecKp:Rep9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgkpxbFu9hbFu9hbFu9hbFu9habpbbbglakpbbbgrpmlvorxmPsCXQL358E8Fgvczp:TegqavcHp:Tep9qgicdp:Teaip9qgiclp:Teaip9qgicwp:Teaip9qgop;6ep;NegialarpmbediwDqkzHOAKY8AEgDpxFFbbFFbbFFbbFFbbglp9ograDczp:Segwp:Ueavczp:Reczp:SegDp:Xep;6ep;Mepxbbn0bbn0bbn0bbn0gvp;Kealp9oaiarawaDp:Uep:Xep;6ep;Meavp;Keczp:Rep9qgwaiaoaqcep:Rep9oaqpxebbbebbbebbbebbbp9op9qp;6ep;Meavp;Keczp:ReaiaDarp:Uep;6ep;Meavp;Kealp9op9qgipmwDKYqk8AExm35Ps8E8FpkbbabawaipmbezHdiOAlvCXorQLpkbbabcafhbadclfgdae6mbkkk9teiucbcbydj:G:cjbgeabcifc98GfgbBdj:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkxebcj:Gdklz:zbb";
        var detector = new Uint8Array([
          0,
          97,
          115,
          109,
          1,
          0,
          0,
          0,
          1,
          4,
          1,
          96,
          0,
          0,
          3,
          3,
          2,
          0,
          0,
          5,
          3,
          1,
          0,
          1,
          12,
          1,
          0,
          10,
          22,
          2,
          12,
          0,
          65,
          0,
          65,
          0,
          65,
          0,
          252,
          10,
          0,
          0,
          11,
          7,
          0,
          65,
          0,
          253,
          15,
          26,
          11
        ]);
        var wasmpack = new Uint8Array([
          32,
          0,
          65,
          2,
          1,
          106,
          34,
          33,
          3,
          128,
          11,
          4,
          13,
          64,
          6,
          253,
          10,
          7,
          15,
          116,
          127,
          5,
          8,
          12,
          40,
          16,
          19,
          54,
          20,
          9,
          27,
          255,
          113,
          17,
          42,
          67,
          24,
          23,
          146,
          148,
          18,
          14,
          22,
          45,
          70,
          69,
          56,
          114,
          101,
          21,
          25,
          63,
          75,
          136,
          108,
          28,
          118,
          29,
          73,
          115
        ]);
        if (typeof WebAssembly !== "object") {
          return {
            supported: false
          };
        }
        var wasm = WebAssembly.validate(detector) ? unpack(wasm_simd) : unpack(wasm_base);
        var instance;
        var ready2 = WebAssembly.instantiate(wasm, {}).then(function(result) {
          instance = result.instance;
          instance.exports.__wasm_call_ctors();
        });
        function unpack(data) {
          var result = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            var ch = data.charCodeAt(i);
            result[i] = ch > 96 ? ch - 97 : ch > 64 ? ch - 39 : ch + 4;
          }
          var write = 0;
          for (var i = 0; i < data.length; ++i) {
            result[write++] = result[i] < 60 ? wasmpack[result[i]] : (result[i] - 60) * 64 + result[++i];
          }
          return result.buffer.slice(0, write);
        }
        function decode(instance2, fun, target, count, size, source, filter) {
          var sbrk = instance2.exports.sbrk;
          var count4 = count + 3 & ~3;
          var tp = sbrk(count4 * size);
          var sp = sbrk(source.length);
          var heap = new Uint8Array(instance2.exports.memory.buffer);
          heap.set(source, sp);
          var res = fun(tp, count, size, sp, source.length);
          if (res == 0 && filter) {
            filter(tp, count4, size);
          }
          target.set(heap.subarray(tp, tp + count * size));
          sbrk(tp - sbrk(0));
          if (res != 0) {
            throw new Error("Malformed buffer data: " + res);
          }
        }
        var filters = {
          NONE: "",
          OCTAHEDRAL: "meshopt_decodeFilterOct",
          QUATERNION: "meshopt_decodeFilterQuat",
          EXPONENTIAL: "meshopt_decodeFilterExp",
          COLOR: "meshopt_decodeFilterColor"
        };
        var decoders = {
          ATTRIBUTES: "meshopt_decodeVertexBuffer",
          TRIANGLES: "meshopt_decodeIndexBuffer",
          INDICES: "meshopt_decodeIndexSequence"
        };
        var workers = [];
        var requestId = 0;
        function createWorker(url) {
          var worker = {
            object: new Worker(url),
            pending: 0,
            requests: {}
          };
          worker.object.onmessage = function(event) {
            var data = event.data;
            worker.pending -= data.count;
            worker.requests[data.id][data.action](data.value);
            delete worker.requests[data.id];
          };
          return worker;
        }
        function initWorkers(count) {
          var source = "self.ready = WebAssembly.instantiate(new Uint8Array([" + new Uint8Array(wasm) + "]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = " + workerProcess.name + ";" + decode.toString() + workerProcess.toString();
          var blob = new Blob([source], { type: "text/javascript" });
          var url = URL.createObjectURL(blob);
          for (var i = workers.length; i < count; ++i) {
            workers[i] = createWorker(url);
          }
          for (var i = count; i < workers.length; ++i) {
            workers[i].object.postMessage({});
          }
          workers.length = count;
          URL.revokeObjectURL(url);
        }
        function decodeWorker(count, size, source, mode, filter) {
          var worker = workers[0];
          for (var i = 1; i < workers.length; ++i) {
            if (workers[i].pending < worker.pending) {
              worker = workers[i];
            }
          }
          return new Promise(function(resolve, reject) {
            var data = new Uint8Array(source);
            var id = ++requestId;
            worker.pending += count;
            worker.requests[id] = { resolve, reject };
            worker.object.postMessage({ id, count, size, source: data, mode, filter }, [data.buffer]);
          });
        }
        function workerProcess(event) {
          var data = event.data;
          self.ready.then(function(instance2) {
            if (!data.id) {
              return self.close();
            }
            try {
              var target = new Uint8Array(data.count * data.size);
              decode(instance2, instance2.exports[data.mode], target, data.count, data.size, data.source, instance2.exports[data.filter]);
              self.postMessage({ id: data.id, count: data.count, action: "resolve", value: target }, [target.buffer]);
            } catch (error) {
              self.postMessage({ id: data.id, count: data.count, action: "reject", value: error });
            }
          });
        }
        return {
          ready: ready2,
          supported: true,
          useWorkers: function(count) {
            initWorkers(count);
          },
          decodeVertexBuffer: function(target, count, size, source, filter) {
            decode(instance, instance.exports.meshopt_decodeVertexBuffer, target, count, size, source, instance.exports[filters[filter]]);
          },
          decodeIndexBuffer: function(target, count, size, source) {
            decode(instance, instance.exports.meshopt_decodeIndexBuffer, target, count, size, source);
          },
          decodeIndexSequence: function(target, count, size, source) {
            decode(instance, instance.exports.meshopt_decodeIndexSequence, target, count, size, source);
          },
          decodeGltfBuffer: function(target, count, size, source, mode, filter) {
            decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
          },
          decodeGltfBufferAsync: function(count, size, source, mode, filter) {
            if (workers.length > 0) {
              return decodeWorker(count, size, source, decoders[mode], filters[filter]);
            }
            return ready2.then(function() {
              var target = new Uint8Array(count * size);
              decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
              return target;
            });
          }
        };
      })();
    }
  });

  // three/examples/jsm/utils/BufferGeometryUtils.js
  function mergeGeometries(geometries, useGroups = false) {
    const isIndexed = geometries[0].index !== null;
    const attributesUsed = new Set(Object.keys(geometries[0].attributes));
    const morphAttributesUsed = new Set(Object.keys(geometries[0].morphAttributes));
    const attributes = {};
    const morphAttributes = {};
    const morphTargetsRelative = geometries[0].morphTargetsRelative;
    const mergedGeometry = new import_three.BufferGeometry();
    mergedGeometry.morphTargetsRelative = morphTargetsRelative;
    let offset = 0;
    for (let i = 0; i < geometries.length; ++i) {
      const geometry = geometries[i];
      let attributesCount = 0;
      let morphAttributesCount = 0;
      if (isIndexed !== (geometry.index !== null)) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.");
        return null;
      }
      for (const name in geometry.attributes) {
        if (!attributesUsed.has(name)) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + '. All geometries must have compatible attributes; make sure "' + name + '" attribute exists among all geometries, or in none of them.');
          return null;
        }
        if (attributes[name] === void 0) attributes[name] = [];
        attributes[name].push(geometry.attributes[name]);
        attributesCount++;
      }
      if (attributesCount !== attributesUsed.size) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". Make sure all geometries have the same number of attributes.");
        return null;
      }
      if (morphTargetsRelative !== geometry.morphTargetsRelative) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". .morphTargetsRelative must be consistent throughout all geometries.");
        return null;
      }
      for (const name in geometry.morphAttributes) {
        if (!morphAttributesUsed.has(name)) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ".  .morphAttributes must be consistent throughout all geometries.");
          return null;
        }
        if (geometry.morphAttributes[name].length !== geometries[0].morphAttributes[name].length) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + '. All geometries must have the same number of morph targets for the "' + name + '" morph attribute.');
          return null;
        }
        if (morphAttributes[name] === void 0) morphAttributes[name] = [];
        morphAttributes[name].push(geometry.morphAttributes[name]);
        morphAttributesCount++;
      }
      if (morphAttributesCount !== morphAttributesUsed.size) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". Make sure all geometries have the same number of morph attributes.");
        return null;
      }
      if (useGroups) {
        let count;
        if (isIndexed) {
          count = geometry.index.count;
        } else if (geometry.attributes.position !== void 0) {
          count = geometry.attributes.position.count;
        } else {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". The geometry must have either an index or a position attribute");
          return null;
        }
        mergedGeometry.addGroup(offset, count, i);
        offset += count;
      }
    }
    if (isIndexed) {
      let indexOffset = 0;
      const mergedIndex = [];
      for (let i = 0; i < geometries.length; ++i) {
        const index = geometries[i].index;
        for (let j = 0; j < index.count; ++j) {
          mergedIndex.push(index.getX(j) + indexOffset);
        }
        indexOffset += geometries[i].attributes.position.count;
      }
      mergedGeometry.setIndex(mergedIndex);
    }
    for (const name in attributes) {
      const mergedAttribute = mergeAttributes(attributes[name]);
      if (!mergedAttribute) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + name + " attribute.");
        return null;
      }
      mergedGeometry.setAttribute(name, mergedAttribute);
    }
    for (const name in morphAttributes) {
      const numMorphTargets = morphAttributes[name][0].length;
      if (numMorphTargets === 0) continue;
      mergedGeometry.morphAttributes = mergedGeometry.morphAttributes || {};
      mergedGeometry.morphAttributes[name] = [];
      for (let i = 0; i < numMorphTargets; ++i) {
        const morphAttributesToMerge = [];
        for (let j = 0; j < morphAttributes[name].length; ++j) {
          morphAttributesToMerge.push(morphAttributes[name][j][i]);
        }
        const mergedMorphAttribute = mergeAttributes(morphAttributesToMerge);
        if (!mergedMorphAttribute) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + name + " morphAttribute.");
          return null;
        }
        mergedGeometry.morphAttributes[name].push(mergedMorphAttribute);
      }
    }
    return mergedGeometry;
  }
  function mergeAttributes(attributes) {
    let TypedArray;
    let itemSize;
    let normalized;
    let gpuType = -1;
    let arrayLength = 0;
    for (let i = 0; i < attributes.length; ++i) {
      const attribute = attributes[i];
      if (TypedArray === void 0) TypedArray = attribute.array.constructor;
      if (TypedArray !== attribute.array.constructor) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.");
        return null;
      }
      if (itemSize === void 0) itemSize = attribute.itemSize;
      if (itemSize !== attribute.itemSize) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.");
        return null;
      }
      if (normalized === void 0) normalized = attribute.normalized;
      if (normalized !== attribute.normalized) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.");
        return null;
      }
      if (gpuType === -1) gpuType = attribute.gpuType;
      if (gpuType !== attribute.gpuType) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.");
        return null;
      }
      arrayLength += attribute.count * itemSize;
    }
    const array = new TypedArray(arrayLength);
    const result = new import_three.BufferAttribute(array, itemSize, normalized);
    let offset = 0;
    for (let i = 0; i < attributes.length; ++i) {
      const attribute = attributes[i];
      if (attribute.isInterleavedBufferAttribute) {
        const tupleOffset = offset / itemSize;
        for (let j = 0, l = attribute.count; j < l; j++) {
          for (let c = 0; c < itemSize; c++) {
            const value = attribute.getComponent(j, c);
            result.setComponent(j + tupleOffset, c, value);
          }
        }
      } else {
        array.set(attribute.array, offset);
      }
      offset += attribute.count * itemSize;
    }
    if (gpuType !== void 0) {
      result.gpuType = gpuType;
    }
    return result;
  }
  var import_three;
  var init_BufferGeometryUtils = __esm({
    "three/examples/jsm/utils/BufferGeometryUtils.js"() {
      import_three = __toESM(require_three());
    }
  });

  // flat.js
  function comic(im, { holes, most = 1024 }) {
    const k = Math.min(1, most / Math.max(im.width, im.height)), W = Math.max(1, im.width * k | 0), H = Math.max(1, im.height * k | 0), N2 = W * H, u = Math.max(W, H) / 1024, x = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    const Y = new Float32Array(N2), C = [0, 1, 2, 3].map(() => new Float32Array(N2));
    for (let i = 0; i < N2; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = Y[i] = 0.3 * r + 0.59 * g + 0.11 * b, w = (y + 12) ** 2;
      C[0][i] = r * w;
      C[1][i] = g * w;
      C[2][i] = b * w;
      C[3][i] = w;
    }
    const hue = [0, 2].map((c) => {
      const o = new Float32Array(N2);
      for (let i = 0; i < N2; i++) o[i] = 110 * (d[i * 4 + c] - Y[i]) / (Y[i] + 28);
      return o;
    }), cross = (step3) => {
      const o = new Float32Array(N2);
      for (let i = step3; i < N2; i++) {
        const h = Math.abs(hue[0][i] - hue[0][i - step3]) + Math.abs(hue[1][i] - hue[1][i - step3]);
        o[i] = 1 + 1.1 * Math.max(0, Math.abs(Y[i] - Y[i - step3]) - 7) + 5 * Math.max(0, h - 1.6);
      }
      return o;
    }, across = cross(1), down = cross(W);
    for (let n = 0; n < 3; n++) {
      const a = -Math.SQRT2 / (48 * u * Math.sqrt(3) * 2 ** (2 - n) / Math.sqrt(63)), V9 = new Float32Array(N2);
      for (let i = 0; i < N2; i++) V9[i] = Math.exp(a * across[i]);
      for (const c of C) for (let y = 0; y < H; y++) {
        const o = y * W;
        for (let i = o + 1; i < o + W; i++) c[i] += V9[i] * (c[i - 1] - c[i]);
        for (let i = o + W - 2; i >= o; i--) c[i] += V9[i + 1] * (c[i + 1] - c[i]);
      }
      for (let i = 0; i < N2; i++) V9[i] = Math.exp(a * down[i]);
      for (const c of C) {
        for (let i = W; i < N2; i++) c[i] += V9[i] * (c[i - W] - c[i]);
        for (let i = N2 - W - 1; i >= 0; i--) c[i] += V9[i + W] * (c[i + W] - c[i]);
      }
    }
    const blur = (v, R) => {
      const t = new Float32Array(N2), o = new Float32Array(N2), n = 2 * R + 1;
      for (let y = 0; y < H; y++) {
        const a = y * W;
        let s2 = v[a] * R;
        for (let q = 0; q <= R; q++) s2 += v[a + Math.min(W - 1, q)];
        for (let q = 0; q < W; q++) {
          t[a + q] = s2 / n;
          s2 += v[a + Math.min(W - 1, q + R + 1)] - v[a + Math.max(0, q - R)];
        }
      }
      const s = new Float32Array(W);
      for (let q = -R; q <= R; q++) {
        const a = Math.min(H - 1, Math.max(0, q)) * W;
        for (let i = 0; i < W; i++) s[i] += t[a + i];
      }
      for (let y = 0; y < H; y++) {
        const a = Math.min(H - 1, y + R + 1) * W, b = Math.max(0, y - R) * W;
        for (let i = 0; i < W; i++) {
          o[y * W + i] = s[i] / n;
          s[i] += t[a + i] - t[b + i];
        }
      }
      return o;
    };
    const fine = u > 0.4 ? blur(Y, 1) : Y, soft = blur(blur(Y, Math.max(1, Math.round(2 * u))), Math.max(1, Math.round(2 * u))), wide2 = blur(blur(Y, Math.round(5 * u) || 1), Math.round(5 * u) || 1), pen = new Float32Array(N2), out = new Uint8Array(N2 * 4), ramp2 = (v, a, b) => {
      v = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return v * v * (3 - 2 * v);
    };
    for (let i = 0; i < N2; i++) pen[i] = (fine[i] + 9) / (wide2[i] + 9);
    const seen = new Uint8Array(N2), least = 26 * u * u;
    for (let i = 0; i < N2; i++) if (pen[i] < 0.8 && !seen[i]) {
      const S = [i];
      seen[i] = 1;
      for (let q = 0; q < S.length; q++) for (const j of [S[q] - 1, S[q] + 1, S[q] - W, S[q] + W]) if (j >= 0 && j < N2 && !seen[j] && pen[j] < 0.8) {
        seen[j] = 1;
        S.push(j);
      }
      if (S.length < least) for (const j of S) pen[j] = 1;
    }
    for (let i = 0; i < N2; i++) {
      const w = C[3][i], f = [C[0][i] / w, C[1][i] / w, C[2][i] / w], y = 0.3 * f[0] + 0.59 * f[1] + 0.11 * f[2], tone = Math.log2(y + 14) * 2.1, flat2 = (2 ** ((Math.floor(tone) + ramp2(tone % 1, 0.44, 0.56) + 0.1) / 2.1) - 14) / (y + 0.01), dark = 1 - ramp2((soft[i] + 8) / (y + 8), 0.6, 0.68);
      for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.min(255, Math.max(0, f[j] * flat2) * (1 - dark * [0.42, 0.46, 0.36][j]));
      out[i * 4 + 3] = holes ? d[i * 4 + 3] : 255 * Math.min(1, Math.max(0, 0.5 + (pen[i] - 0.77) * 1.6));
    }
    return { data: out, width: W, height: H };
  }
  function toon(im, { holes, face: face2, flipY, fineInk }) {
    const k = Math.min(1, 512 / Math.max(im.width, im.height)), W = Math.max(1, im.width * k | 0), H = Math.max(1, im.height * k | 0), N2 = W * H, x = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, F = [0, 1, 2].map(() => new Float32Array(N2)), Y = new Float32Array(N2);
    const blur = (v, R, o = new Float32Array(N2)) => {
      const t = new Float32Array(N2), n = 2 * R + 1;
      for (let y = 0; y < H; y++) {
        const a = y * W;
        let s = v[a] * R;
        for (let q = 0; q <= R; q++) s += v[a + Math.min(W - 1, q)];
        for (let q = 0; q < W; q++) {
          t[a + q] = s / n;
          s += v[a + Math.min(W - 1, q + R + 1)] - v[a + Math.max(0, q - R)];
        }
      }
      for (let q = 0; q < W; q++) {
        let s = t[q] * R;
        for (let y = 0; y <= R; y++) s += t[Math.min(H - 1, y) * W + q];
        for (let y = 0; y < H; y++) {
          o[y * W + q] = s / n;
          s += t[Math.min(H - 1, y + R + 1) * W + q] - t[Math.max(0, y - R) * W + q];
        }
      }
      return o;
    };
    for (let i = 0; i < N2; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = Y[i] = 0.3 * r + 0.59 * g + 0.11 * b;
      F[0][i] = 110 * (r - y) / (y + 28);
      F[1][i] = 110 * (b - y) / (y + 28);
      F[2][i] = 13 * Math.log2(y + 14);
    }
    const S = [];
    for (let i = 0; i < N2; i += Math.max(1, N2 / 5e3 | 0)) S.push([F[0][i], F[1][i], F[2][i], i]);
    const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    let P = [S[S.length >> 1]];
    const D = S.map((s) => far(s, P[0]));
    while (P.length < PAINTS) {
      let b = 0;
      for (let i = 1; i < S.length; i++) if (D[i] > D[b]) b = i;
      if (D[b] < 110) break;
      P.push(S[b]);
      for (let i = 0; i < S.length; i++) D[i] = Math.min(D[i], far(S[i], S[b]));
    }
    const pick = (f2) => {
      let b = 0, e = 1e9;
      for (let c = 0; c < P.length; c++) {
        const q = far(f2, P[c]);
        if (q < e) {
          e = q;
          b = c;
        }
      }
      return b;
    };
    for (let n = 0; n < 7; n++) {
      const M7 = P.map(() => [0, 0, 0, 0]);
      for (const f2 of S) {
        const m = M7[pick(f2)];
        m[0] += f2[0];
        m[1] += f2[1];
        m[2] += f2[2];
        m[3]++;
      }
      P = P.map((p, c) => M7[c][3] ? M7[c].slice(0, 3).map((v) => v / M7[c][3]) : p);
    }
    const who = new Uint8Array(N2), f = [0, 0, 0], tint = P.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < N2; i++) {
      f[0] = F[0][i];
      f[1] = F[1][i];
      f[2] = F[2][i];
      const c = who[i] = pick(f), w = (Y[i] + 6) ** 2, t = tint[c];
      t[0] += d[i * 4] * w;
      t[1] += d[i * 4 + 1] * w;
      t[2] += d[i * 4 + 2] * w;
      t[3] += w;
    }
    const share2 = P.map((_, c) => {
      const v = new Float32Array(N2);
      for (let i = 0; i < N2; i++) v[i] = who[i] === c ? 1 : 0;
      return blur(blur(v, 2), 2);
    }), fine = blur(Y, 1), wide2 = blur(blur(Y, 4), 4), line2 = new Float32Array(N2);
    for (let i = 0; i < N2; i++) line2[i] = (fine[i] + 9) / (wide2[i] + 9) < 0.62 ? 1 : 0;
    const seen = new Uint8Array(N2);
    for (let i = 0; i < N2; i++) if (line2[i] && !seen[i]) {
      const q = [i];
      seen[i] = 1;
      for (let n = 0; n < q.length; n++) for (const j of [q[n] - 1, q[n] + 1, q[n] - W, q[n] + W]) if (j >= 0 && j < N2 && line2[j] && !seen[j]) {
        seen[j] = 1;
        q.push(j);
      }
      if (q.length < (fineInk ? 3 : 14)) for (const j of q) line2[j] = 0;
    }
    const pen = blur(line2, 1);
    const U = 2 * W, V9 = 2 * H, out = new Uint8Array(U * V9 * 4), kind = new Uint8Array(U * V9), paint2 = tint.map((t) => t.slice(0, 3).map((v) => v / (t[3] || 1)));
    for (let y = 0; y < V9; y++) for (let x2 = 0; x2 < U; x2++) {
      const a = Math.min(W - 1, Math.max(0, x2 - 1) >> 1), b = Math.min(H - 1, Math.max(0, y - 1) >> 1), a1 = Math.min(W - 1, a + 1), b1 = Math.min(H - 1, b + 1), u = x2 & 1 ? 0.25 : 0.75, v = y & 1 ? 0.25 : 0.75, i = b * W + a, j = b * W + a1, m = b1 * W + a, n = b1 * W + a1, mix2 = (z) => (z[i] * (1 - u) + z[j] * u) * (1 - v) + (z[m] * (1 - u) + z[n] * u) * v;
      let best2 = 0, top = -1;
      for (let c = 0; c < P.length; c++) {
        const z = share2[c];
        if (z[i] + z[n] + z[j] + z[m] <= top) continue;
        const e = mix2(z);
        if (e > top) {
          top = e;
          best2 = c;
        }
      }
      const o = (y * U + x2) * 4;
      kind[y * U + x2] = best2;
      for (let q = 0; q < 3; q++) out[o + q] = paint2[best2][q];
      out[o + 3] = holes ? d[i * 4 + 3] : 255 * Math.min(1, Math.max(0, 0.5 - (mix2(pen) - 0.42) * 1.4));
    }
    if (fineInk && !holes) {
      for (let y = 0; y < V9; y++) for (let x2 = 0; x2 < U; x2++) {
        const i = (y >> 1) * W + (x2 >> 1);
        if (Y[i] < 46 && Y[i] < 0.59 * wide2[i]) out[(y * U + x2) * 4 + 3] = 0;
      }
    }
    if (face2) {
      const m = new OffscreenCanvas(U, V9).getContext("2d", { willReadFrequently: true });
      for (const [a, b, c, mouth] of face2) {
        m.fillStyle = m.strokeStyle = mouth ? "#ff0" : "#f00";
        m.beginPath();
        for (const [q, w] of [a, b, c]) m.lineTo(q * U, (flipY ? 1 - w : w) * V9);
        m.closePath();
        m.fill();
        m.stroke();
      }
      const M7 = m.getImageData(0, 0, U, V9).data;
      let x0 = U, x1 = 0, y0 = V9, y1 = 0;
      const votes = P.map(() => 0);
      for (let y = 0; y < V9; y++) for (let x2 = 0; x2 < U; x2++) if (M7[(y * U + x2) * 4] > 99) {
        x0 = Math.min(x0, x2);
        x1 = Math.max(x1, x2);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        votes[who[Math.min(H - 1, y >> 1) * W + Math.min(W - 1, x2 >> 1)]] += 1;
      }
      const skin = votes.map((v, c) => [v * Math.min(1, (0.3 * paint2[c][0] + 0.59 * paint2[c][1] + 0.11 * paint2[c][2]) / 130) ** 2, c]).sort((a, b) => b[0] - a[0])[0][1], other = P.map((p) => (p[0] - P[skin][0]) ** 2 + (p[1] - P[skin][1]) ** 2 + 2.5 * (p[2] - P[skin][2]) ** 2 > 420);
      const lit = [];
      for (let y = y0; y <= y1; y += 2) for (let x2 = x0; x2 <= x1; x2 += 2) {
        const i = (y >> 1) * W + (x2 >> 1);
        if (M7[(y * U + x2) * 4] > 99 && far([F[0][i], F[1][i], 0], [P[skin][0], P[skin][1], 0]) < 420) lit.push([Y[i], i]);
      }
      lit.sort((a, b) => a[0] - b[0]);
      const some = lit.slice(lit.length * 0.6 | 0, lit.length * 0.9 | 0);
      if (some.length > 20) {
        paint2[skin] = [0, 1, 2].map((q) => some.reduce((s, [, i]) => s + d[i * 4 + q], 0) / some.length);
        for (let i = 0; i < U * V9; i++) if (kind[i] === skin) for (let q = 0; q < 3; q++) out[i * 4 + q] = paint2[skin][q];
      }
      if (x1 > x0) {
        const w = x1 - x0 + 1, h = y1 - y0 + 1, c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
        c.drawImage(im, x0 / U * im.width, y0 / V9 * im.height, w / U * im.width, h / V9 * im.height, 0, 0, w, h);
        const e = c.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) L[i] = 0.3 * e[i * 4] + 0.59 * e[i * 4 + 1] + 0.11 * e[i * 4 + 2];
        const all = Math.min(26, Math.max(9, Math.round(0.5 * (face2.per || 0.02) * U))), hop = Math.max(2, all / 6 | 0), mean = (x2, y, R, f2) => {
          let a = 0, n = 0;
          for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v += R > 3 ? hop : 1) for (let u = Math.max(0, x2 - R); u <= Math.min(w - 1, x2 + R); u += R > 3 ? hop : 1) if (R < 4 || M7[((v + y0) * U + u + x0) * 4] > 99) {
            a += f2(v * w + u);
            n++;
          }
          return a / (n || 1);
        };
        const base_ = (o) => other[kind[o]] ? kind[o] : skin, depths = [];
        for (let y = 0; y < h; y += 2) for (let x2 = 0; x2 < w; x2 += 2) {
          const o = (y + y0) * U + x2 + x0;
          if (M7[o * 4] > 99 && base_(o) === skin) depths.push((mean(x2, y, 1, (i) => L[i]) + 9) / (mean(x2, y, all, (i) => L[i]) + 9));
        }
        depths.sort((a, b) => a - b);
        const ink = Math.min(0.86, Math.max(0.72, depths[depths.length * 0.06 | 0] || 0));
        for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
          const o = ((y + y0) * U + x2 + x0) * 4;
          if (M7[o] < 100) continue;
          const l = mean(x2, y, 1, (i) => L[i]), wide3 = mean(x2, y, all, (i) => L[i]), q = [0, 1, 2].map((j) => mean(x2, y, 1, (i) => e[i * 4 + j])), red = 110 * (q[0] - l) / (l + 28), blue = 110 * (q[2] - l) / (l + 28), lips = M7[o + 1] > 99 && red > P[skin][0] + 9 && l > 32, base = base_(o / 4), sure = base === skin && far([red, blue, 0], [P[skin][0], P[skin][1], 0]) > 420, white = base === skin && l > wide3 * 1.16 && red < P[skin][0] * 0.55;
          const from = white ? q.map((v) => Math.min(255, v * 1.25 + 20)) : lips && base === skin ? paint2[skin].map((v, j) => v * [0.86, 0.5, 0.5][j]) : sure ? q : paint2[base];
          for (let j = 0; j < 3; j++) out[o + j] = from[j];
          out[o + 3] = 255 * Math.min(1, Math.max(0, 0.5 + ((l + 9) / (wide3 + 9) - (lips ? 0.5 : base === skin ? ink : 0.58)) * 2));
        }
      }
    }
    return { data: out, width: U, height: V9 };
  }
  var PAINTS;
  var init_flat = __esm({
    "flat.js"() {
      PAINTS = 14;
      if (typeof WorkerGlobalScope !== "undefined") onmessage = ({ data: { id, art, im, how } }) => {
        try {
          const o = (art === "toon" ? toon : comic)(im, how);
          im.close?.();
          postMessage({ id, ...o }, [o.data.buffer]);
        } catch (e) {
          postMessage({ id, error: String(e) });
        }
      };
    }
  });

  // art.js
  function noirOf(n) {
    if (!n) return null;
    const { palette = "classic", accent, dots = true, grain = false } = typeof n === "string" ? { palette: n } : n;
    if (palette !== "custom" && !(palette in NOIR)) throw new Error(`noir must be one of ${[...Object.keys(NOIR), "custom"].join(", ")}`);
    const ink = palette === "custom" ? accent || "#9a70ff" : NOIR[palette];
    if (ink && !/^#[0-9a-f]{6}$/i.test(ink)) throw new Error("accent must be a colour like #9a70ff");
    return { palette, ...palette === "custom" && { accent: ink }, dots: !!dots, grain: !!grain, ink };
  }
  function startWorker(slot) {
    const worker = new Worker(new URL(__given.art + "flat.js", document.baseURI), { type: "module" });
    const jobs = /* @__PURE__ */ new Map();
    const stop = () => {
      if (crew[slot]?.worker !== worker) return;
      crew[slot] = null;
      worker.terminate();
      for (const done of jobs.values()) done({ error: "no worker" });
      jobs.clear();
    };
    worker.onmessage = ({ data }) => {
      const done = jobs.get(data.id);
      jobs.delete(data.id);
      done?.(data);
    };
    worker.onerror = worker.onmessageerror = stop;
    return { worker, jobs, stop };
  }
  async function redraw(art, im, how) {
    const here = () => (art === "comic" ? comic : toon)(im, how);
    const id = last++, slot = id % Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    let team, copy2;
    try {
      team = crew[slot] ??= startWorker(slot);
      copy2 = await createImageBitmap(im, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
      if (crew[slot] !== team) {
        copy2.close();
        return here();
      }
      const got = await new Promise((done) => {
        team.jobs.set(id, done);
        team.worker.postMessage({ id, art: art === "comic" ? art : "toon", im: copy2, how }, [copy2]);
      });
      if (!got.error) return got;
    } catch {
      team?.jobs.delete(id);
      copy2?.close();
    }
    return here();
  }
  function flatten(tex, holes, art = "comic", face2 = null) {
    const im = tex?.image;
    if (!im?.width || tex.isCompressedTexture || typeof OffscreenCanvas === "undefined") return Promise.resolve(tex);
    const got = drawings[art].get(tex.source);
    if (got) return got;
    const p = redraw(art, im, { holes, face: face2, flipY: tex.flipY, fineInk: tex.userData?.fineInk }).then(({ data, width, height }) => {
      const t = new T.DataTexture(data, width, height);
      for (const k of ["flipY", "wrapS", "wrapT", "channel", "colorSpace", "anisotropy"]) t[k] = tex[k];
      t.offset.copy(tex.offset);
      t.repeat.copy(tex.repeat);
      t.rotation = tex.rotation;
      t.magFilter = T.LinearFilter;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.needsUpdate = true;
      tex.addEventListener("dispose", () => t.dispose());
      return t;
    }).catch(() => tex);
    drawings[art].set(tex.source, p);
    return p;
  }
  function noseOn(g, eyes) {
    const p = g.attributes.position, n = g.attributes.normal, N2 = p.count, out = new Float32Array(N2 * 3);
    g.setAttribute("nose", new T.BufferAttribute(out, 3));
    if (g.userData.plain) {
      for (let i = 0; i < N2; i++) out[i * 3 + 2] = g.userData.plain[i];
      return null;
    }
    if (!eyes?.nose || !eyes.wide) return null;
    const [X, Y, Z] = eyes.nose, w = eyes.wide, u = (i) => (p.getX(i) - X) / w, v = (i) => (p.getY(i) - Y) / w, q = (i) => (p.getZ(i) - Z) / w;
    if (eyes.guess) {
      for (let i = 0; i < N2; i++) if (Math.abs(u(i)) < 2.5 && v(i) > -2.6 && v(i) < 2.2 && q(i) > -3) {
        out[i * 3] = u(i);
        out[i * 3 + 1] = v(i);
        out[i * 3 + 2] = 2;
      }
      return null;
    }
    let top = -0.2, lip = -0.2, foot = -0.5;
    for (let i = 0; i < N2; i++) {
      if (Math.abs(u(i)) > 0.22 || q(i) > 0.1 || q(i) < -2 || n.getZ(i) < 0.2 * Math.hypot(n.getX(i), n.getY(i), n.getZ(i))) continue;
      if (v(i) > 0.8 && v(i) < 1.45) top = Math.min(top, q(i));
      if (v(i) < -0.3 && v(i) > -0.75) {
        if (q(i) < lip) {
          lip = q(i);
          foot = v(i);
        }
      }
    }
    const near = new Float32Array(N2);
    for (let i = 0; i < N2; i++) {
      const a = u(i), b = v(i), c = q(i);
      if (Math.abs(a) > 2.5 || b < -2.6 || b > 2.2 || c < -3 || c > 0.3) continue;
      const t = Math.min(1, Math.max(0, (b + 0.45) / 1.55));
      out[i * 3] = a;
      out[i * 3 + 1] = b < 0 ? b * 0.5 / -foot : b;
      out[i * 3 + 2] = 3 + c - (lip + (top - lip) * t) + a * a * 0.12;
      near[i] = Math.max(0, 1 - Math.max(Math.abs(a) / 1.1, Math.abs(b + 0.15) / 0.6) ** 4);
    }
    return near;
  }
  function ready(g, eyes) {
    if (g.attributes.calm || !g.attributes.normal) return;
    const p = g.attributes.position, n = g.attributes.normal, N2 = p.count, ix = g.index, at2 = /* @__PURE__ */ new Map(), who = new Uint32Array(N2);
    let W = 0;
    g.computeBoundingBox();
    const f = 2e4 / (g.boundingBox.getSize(new T.Vector3()).length() || 1);
    for (let i = 0; i < N2; i++) {
      const k = `${Math.round(p.getX(i) * f)},${Math.round(p.getY(i) * f)},${Math.round(p.getZ(i) * f)}`;
      let w = at2.get(k);
      if (w === void 0) at2.set(k, w = W++);
      who[i] = w;
    }
    let a = new Float32Array(N2 * 3);
    for (let i = 0; i < N2; i++) {
      a[i * 3] = n.getX(i);
      a[i * 3 + 1] = n.getY(i);
      a[i * 3 + 2] = n.getZ(i);
    }
    const even = (v) => {
      for (let i = 0; i < v.length; i += 3) {
        const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1;
        v[i] /= l;
        v[i + 1] /= l;
        v[i + 2] /= l;
      }
      return v;
    };
    even(a);
    const nose2 = noseOn(g, eyes), own = nose2 && a.slice();
    const E = ix ? ix.count : N2, id = (i) => ix ? ix.getX(i) : i, sum = new Float32Array(W * 3), many = new Uint16Array(W), out = new Float32Array(N2 * 3), away = new Float32Array(W * 4), sides = /* @__PURE__ */ new Map(), P = [p.getX.bind(p), p.getY.bind(p), p.getZ.bind(p)];
    for (let i = 0; i < N2; i++) {
      many[who[i]]++;
      for (let j = 0; j < 3; j++) sum[who[i] * 3 + j] += a[i * 3 + j];
    }
    for (let t = 0; t < E; t += 3) for (let q = 0; q < 3; q++) {
      const i = id(t + q), j = id(t + (q + 1) % 3), u = who[i], v = who[j], d = P.map((f2) => f2(i) - f2(j));
      for (let c = 0; c < 3; c++) {
        away[u * 4 + c] += d[c];
        away[v * 4 + c] -= d[c];
      }
      const l = Math.hypot(...d);
      away[u * 4 + 3] += l;
      away[v * 4 + 3] += l;
      const k = u < v ? u * W + v : v * W + u;
      sides.set(k, (sides.get(k) || 0) + 1);
    }
    const dents = /* @__PURE__ */ new Map(), clamp01 = (v) => Math.max(0, Math.min(1, v)), hem = new Uint8Array(W), join = new Uint8Array(W);
    if (g.userData.drawn || g.userData.pen) sides.clear();
    if (g.userData.join) for (let i = 0; i < N2; i++) join[who[i]] = g.attributes.kind.getX(i) < 0.5 && Math.abs(p.getY(i) - g.userData.join) < 0.07;
    for (const [k, n2] of sides) if (n2 === 1 && !(join[k % W] && join[k / W | 0])) hem[k % W] = hem[k / W | 0] = 1;
    for (let i = 0; i < N2; i++) {
      const w = who[i], n2 = Math.hypot(sum[w * 3], sum[w * 3 + 1], sum[w * 3 + 2]) || 1, thin = n2 < 0.3 * many[w], L = Math.hypot(away[w * 4], away[w * 4 + 1], away[w * 4 + 2]), edge = (thin || hem[w]) && L > 0.2 * away[w * 4 + 3], dent = g.userData.drawn ? clamp01(1 + 7 * (0.1 + (away[w * 4] * sum[w * 3] + away[w * 4 + 1] * sum[w * 3 + 1] + away[w * 4 + 2] * sum[w * 3 + 2]) / n2 / (away[w * 4 + 3] || 1))) : 1;
      if (dent < 1) dents.set(i, dent);
      for (let j = 0; j < 3; j++) out[i * 3 + j] = (thin ? edge ? 0 : a[i * 3 + j] : sum[w * 3 + j] / n2) + (edge ? away[w * 4 + j] / L : 0);
    }
    even(out);
    for (const [i, d] of dents) for (let j = 0; j < 3; j++) out[i * 3 + j] *= d;
    if (g.userData.pen) out.forEach((v, i) => out[i] = v * g.userData.pen);
    const rimmed = new Float32Array(N2);
    for (let i = 0; i < N2; i++) rimmed[i] = hem[who[i]];
    if (g.userData.brim) rimmed.set(g.userData.brim[1], g.userData.brim[0]);
    g.setAttribute("hem", new T.BufferAttribute(rimmed, 1));
    if (eyes?.nose && eyes.wide) for (let i = 0; i < N2; i++) {
      const [X, Y, Z] = eyes.nose, w = eyes.wide;
      if (Math.abs(p.getX(i) - X) < 1.9 * w && p.getY(i) > Y - 0.7 * w && p.getY(i) < Y + 1.8 * w && p.getZ(i) > Z - 2.4 * w) for (let j = 0; j < 3; j++) out[i * 3 + j] *= 0.3;
    }
    if (eyes?.l) {
      for (let i = 0; i < N2; i++) for (const c of [eyes.l, eyes.r]) if (Math.hypot(p.getX(i) - c[0], p.getY(i) - c[1], p.getZ(i) - c[2]) < eyes.wide * 0.95) for (let j = 0; j < 3; j++) out[i * 3 + j] *= 0.35;
    }
    if (g.userData.plain) {
      const { from, all } = g.userData.pens;
      for (let i = 0; i < N2; i++) {
        const k = i < from ? g.userData.plain[i] ? 0 : 1 : all[i - from];
        if (i >= from) {
          out[i * 3] = n.getX(i);
          out[i * 3 + 1] = n.getY(i);
          out[i * 3 + 2] = n.getZ(i);
        }
        for (let j = 0; j < 3; j++) out[i * 3 + j] *= k;
        if (i >= from || g.userData.plain[i]) rimmed[i] = 0;
      }
    }
    for (let r = Math.min(7, Math.round(Math.sqrt(N2 / 900))); r > 0; r--) {
      const b = a.slice();
      for (let t = 0; t < E; t += 3) for (let q = 0; q < 3; q++) {
        const i = id(t + q) * 3, j = id(t + (q + 1) % 3) * 3;
        if (a[i] * a[j] + a[i + 1] * a[j + 1] + a[i + 2] * a[j + 2] > 0.6) for (let c = 0; c < 3; c++) {
          b[i + c] += a[j + c];
          b[j + c] += a[i + c];
        }
      }
      a = even(b);
    }
    if (nose2) {
      for (let i = 0; i < N2 * 3; i++) a[i] += (own[i] - a[i]) * nose2[i / 3 | 0];
      even(a);
    }
    g.setAttribute("calm", new T.BufferAttribute(a, 3));
    if (g.userData.bare) out.fill(0, g.userData.bare[0] * 3, g.userData.bare[1] * 3);
    g.setAttribute("rim", new T.BufferAttribute(out, 3));
  }
  function rounded(g, eyes) {
    if (g.attributes.cel || !g.attributes.normal) return;
    const p = g.attributes.position, n = g.attributes.normal, N2 = p.count, ix = g.index, E = ix ? ix.count : N2, at2 = /* @__PURE__ */ new Map(), who = new Uint32Array(N2), X = [];
    let W = 0;
    g.computeBoundingBox();
    const f = 2e4 / (g.boundingBox.getSize(new T.Vector3()).length() || 1);
    for (let i = 0; i < N2; i++) {
      const k = `${Math.round(p.getX(i) * f)},${Math.round(p.getY(i) * f)},${Math.round(p.getZ(i) * f)}`;
      let w = at2.get(k);
      if (w === void 0) {
        at2.set(k, w = W++);
        X.push(p.getX(i), p.getY(i), p.getZ(i));
      }
      who[i] = w;
    }
    let a = new Float32Array(W * 3);
    const first = new Float32Array(W * 3), even = (v) => {
      for (let i = 0; i < v.length; i += 3) {
        const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1;
        v[i] /= l;
        v[i + 1] /= l;
        v[i + 2] /= l;
      }
      return v;
    };
    for (let i = 0; i < N2; i++) {
      const w = who[i] * 3, q = [n.getX(i), n.getY(i), n.getZ(i)], l = Math.hypot(...q) || 1, back = first[w] * q[0] + first[w + 1] * q[1] + first[w + 2] * q[2] < -0.2 * l;
      for (let j = 0; j < 3; j++) {
        if (!first[w] && !first[w + 1] && !first[w + 2] || j && a[w] === first[w] && !back && first[w + j] === 0) first[w + j] = q[j] / l;
        if (!back) a[w + j] += q[j] / l;
      }
    }
    even(a);
    if (eyes?.nose && eyes.wide) {
      const w = eyes.wide, [x0, y0, z0] = eyes.nose, C = [x0, y0 + 0.5 * w, z0 - 3.4 * w];
      for (let i = 0; i < W; i++) {
        const d = [0, 1, 2].map((j) => X[i * 3 + j] - C[j]), l = Math.hypot(...d), k = 0.9 * Math.min(1, Math.max(0, (5 - l / w) / 0.9)) * Math.min(1, Math.max(0, d[2] / w + 0.8)) * Math.min(1, Math.max(0, (d[1] / w + (g.userData.plain ? 5 : 3.4)) / 0.8));
        if (k) for (let j = 0; j < 3; j++) a[i * 3 + j] += (d[j] * (j === 1 ? 0.6 : 1) / l - a[i * 3 + j]) * k;
      }
      even(a);
    }
    const sides = /* @__PURE__ */ new Set();
    let long = 0;
    for (let t = 0; t < E; t += 3) for (let q = 0; q < 3; q++) {
      const i = who[ix ? ix.getX(t + q) : t + q], j = who[ix ? ix.getX(t + (q + 1) % 3) : t + (q + 1) % 3];
      if (i !== j) sides.add(i < j ? i * W + j : j * W + i);
    }
    const L = Uint32Array.from([...sides].flatMap((k) => [k / W | 0, k % W]));
    for (let e = 0; e < L.length; e += 2) long += Math.hypot(X[L[e] * 3] - X[L[e + 1] * 3], X[L[e] * 3 + 1] - X[L[e + 1] * 3 + 1], X[L[e] * 3 + 2] - X[L[e + 1] * 3 + 2]) / (L.length / 2);
    for (let r = Math.min(24, Math.max(3, Math.round(1.6 * (0.05 / (long || 1)) ** 2))); r > 0; r--) {
      const b = a.slice();
      for (let e = 0; e < L.length; e += 2) {
        const i = L[e] * 3, j = L[e + 1] * 3;
        if (a[i] * a[j] + a[i + 1] * a[j + 1] + a[i + 2] * a[j + 2] > 0.3) for (let c = 0; c < 3; c++) {
          b[i + c] += a[j + c];
          b[j + c] += a[i + c];
        }
      }
      a = even(b);
    }
    const out = new Float32Array(N2 * 3);
    for (let i = 0; i < N2; i++) {
      const w = who[i] * 3, back = a[w] * n.getX(i) + a[w + 1] * n.getY(i) + a[w + 2] * n.getZ(i) < -0.5 * Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
      for (let j = 0; j < 3; j++) out[i * 3 + j] = back ? -a[w + j] : a[w + j];
    }
    g.setAttribute("cel", new T.BufferAttribute(out, 3));
  }
  function faceOf(list, { eyes, rest }) {
    if (eyes?.nose && eyes.wide) return eyes;
    const h = rest?.head?.p, y = rest?.neck_01?.p.y;
    if (!h || !y) return eyes;
    const wide2 = 0.021 * y, nose2 = [h.x, h.y + 1.6 * wide2, -9];
    for (const m of list) {
      const p = m.geometry.attributes.position;
      if (m.isSkinnedMesh) {
        for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - h.x) < wide2 && Math.abs(p.getY(i) - nose2[1]) < 2 * wide2) nose2[2] = Math.max(nose2[2], p.getZ(i));
      }
    }
    return nose2[2] > -9 ? { ...eyes, nose: nose2, wide: wide2, guess: true } : eyes;
  }
  function faceOn(g, { nose: nose2, wide: wide2 } = {}, map) {
    const p = g.attributes.position, uv = g.attributes.uv, ix = g.index, out = [];
    let U = 0, A = 0;
    if (!uv || !nose2) return null;
    const area = ([a, b, c]) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
    for (let t = 0; t < (ix || p).count; t += 3) {
      const v = [0, 1, 2].map((q) => ix ? ix.getX(t + q) : t + q), x = (i) => Math.abs(p.getX(i) - nose2[0]) / wide2, y = (i) => (p.getY(i) - nose2[1]) / wide2;
      const mid = (f) => (f(v[0]) + f(v[1]) + f(v[2])) / 3;
      if (mid(x) > 2.6 || Math.abs(mid(y)) > 2.6 || !v.every((i) => x(i) < 3.6 && Math.abs(y(i)) < 3.6 && p.getZ(i) > nose2[2] - 3 * wide2)) continue;
      const to = v.map((i) => [uv.getX(i) * map.repeat.x + map.offset.x, uv.getY(i) * map.repeat.y + map.offset.y]);
      U += area(to);
      A += area(v.map((i) => [(p.getX(i) - nose2[0]) / wide2, y(i)]));
      out.push([...to, v.every((i) => x(i) < 1.5 && y(i) < -0.2 && y(i) > -2)]);
    }
    out.per = Math.sqrt(U / (A || 1));
    return out;
  }
  function skinOf(g, { nose: nose2, wide: wide2 } = {}, map) {
    const im = map.image, src = map.source;
    if (skins.has(src)) return skins.get(src);
    let out = null;
    const p = g.attributes.position, uv = g.attributes.uv;
    if (!nose2 || !uv || !im?.width) return null;
    try {
      const N2 = 256, x = new OffscreenCanvas(N2, N2).getContext("2d", { willReadFrequently: true }), got = [];
      x.drawImage(im, 0, 0, N2, N2);
      const d = x.getImageData(0, 0, N2, N2).data, at2 = (v) => Math.min(N2 - 1, Math.max(0, Math.floor((v - Math.floor(v)) * N2)));
      for (let i = 0; i < p.count; i++) {
        const a = Math.abs(p.getX(i) - nose2[0]) / wide2, b = (p.getY(i) - nose2[1]) / wide2;
        if (a > 0.5 && a < 2 && b > -1 && b < 0.6 && p.getZ(i) > nose2[2] - 2.2 * wide2) {
          const v = uv.getY(i) * map.repeat.y + map.offset.y, k = (at2(map.flipY ? 1 - v : v) * N2 + at2(uv.getX(i) * map.repeat.x + map.offset.x)) * 4;
          got.push([d[k], d[k + 1], d[k + 2]]);
        }
      }
      got.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
      const [r, G, B] = got[got.length >> 1] || [0, 0, 0], full = (r - Math.min(G, B)) / (r || 1), hue = (G - B) / (r - Math.min(G, B) || 1);
      if (r > 30 && r >= G && r >= B && full > 0.1 && full < 0.8 && hue > 0.05 && hue < 0.85 && (full < 0.7 || hue > 0.25)) out = [1, G / r, B / r, hue];
    } catch {
    }
    skins.set(src, out);
    return out;
  }
  function paint(object, style = "regular", over = null) {
    const art = over && style === "regular" ? "comic" : style, noir = noirOf(over);
    if (!ARTS.includes(art)) throw new Error(`art must be one of ${ARTS.join(", ")}`);
    const list = [];
    object.traverse((m) => m.isMesh && list.push(m));
    const face2 = art === "regular" || object.userData.cartoon ? null : faceOf(list, object.userData);
    for (const m of list) {
      const base = was.get(m) || { material: m.material, geometry: m.geometry };
      was.set(m, base);
      const l = [base.material].flat(), g = base.geometry, on = art !== "regular" && l.some((b) => b.isMeshStandardMaterial);
      m.material = base.material;
      m.geometry = g;
      delete m.onBeforeShadow;
      delete m.onAfterShadow;
      if (!on) continue;
      if (object.userData.pen) g.userData.pen = object.userData.pen;
      ready(g, face2);
      if (art !== "comic") rounded(g, face2);
      const each = (b) => b.isMeshStandardMaterial ? styled(b, art, art !== "comic" && object.userData.bones && b.map ? () => faceOn(g, face2 || void 0, b.map) : null, object.userData.drawn, noir, noir && b.map && skinOf(g, face2 || void 0, b.map)) : b;
      m.material = Array.isArray(base.material) ? l.map(each) : each(l[0]);
      if (!m.isInstancedMesh && !g.isInstancedBufferGeometry) {
        m.geometry = twice(g);
        m.onBeforeShadow = one;
        m.onAfterShadow = two;
      }
    }
    return object;
  }
  function features(root, on) {
    const parts = root.children.filter((m) => m.isSkinnedMesh && m.geometry.attributes.kind), eyes = root.userData.eyes;
    if (!eyes) return;
    for (const m of parts) {
      const a = m.geometry.attributes.position, was2 = m.geometry.userData.rest ??= a.array.slice();
      if (!on) {
        a.array.set(was2);
        a.needsUpdate = true;
        continue;
      }
      for (let i = 0; i < a.count; i++) {
        let x = was2[i * 3], y = was2[i * 3 + 1], z = was2[i * 3 + 2];
        const { l, r, nose: nose2, wide: wide2 } = eyes, reach2 = wide2 * 1.02;
        if (Math.abs(y - l[1]) > wide2 * 2 || z < l[2] - wide2) continue;
        for (const [c, k, R] of [[l, 0.52, reach2], [r, 0.52, reach2], [nose2, -0.3, wide2 * 0.62]]) {
          const dx = x - c[0], dy = y - c[1], dz = z - c[2], d = Math.hypot(dx, dy, dz) / R;
          if (d >= 1) continue;
          const f = k * (1 - d * d) ** 2;
          x += dx * f;
          y += dy * f * (k > 0 ? 1.25 : 1);
          z += dz * f * (k > 0 ? 0.35 : 1);
        }
        a.setXYZ(i, x, y, z);
      }
      a.needsUpdate = true;
    }
  }
  function shape(root, bones, art, head) {
    if (root.userData.cartoon) return;
    const big = art === "toon" || art === "mainstreet";
    if (!head) features(root, big);
    for (const [k, n] of Object.entries(TOON)) if (bones[k]) {
      bones[k].userData.size ??= bones[k].scale.clone();
      bones[k].scale.copy(bones[k].userData.size).multiplyScalar(big ? k === "head" && head || n : 1);
    }
  }
  function put(m, geometry) {
    const b = was.get(m);
    if (b) b.geometry = geometry;
    m.geometry = geometry;
  }
  async function releaseAssets(entries) {
    const settled = await Promise.allSettled(entries);
    disposeAssets(settled.map((result) => result.value));
  }
  function disposeAssets(assets) {
    const seen = /* @__PURE__ */ new Set();
    function release(resource) {
      if (!resource || seen.has(resource)) return;
      seen.add(resource);
      if (resource.isMaterial) {
        for (const value of Object.values(resource)) if (value?.isTexture) release(value);
      } else if (resource.isTexture) {
        const image2 = resource.image;
        if (image2?.close && !seen.has(image2)) {
          seen.add(image2);
          image2.close();
        }
      }
      resource.dispose();
    }
    function mesh(m) {
      release(m.geometry);
      release(m.skeleton);
      if (Array.isArray(m.material)) m.material.forEach(release);
      else release(m.material);
    }
    for (const asset of assets) {
      if (!asset) continue;
      const root = asset.scene || asset.wrap || asset;
      if (root.isObject3D) root.traverse(mesh);
      else release(root);
      if (asset.gear) mesh(asset.gear);
    }
  }
  var T, ARTS, line, LOOK, NOIR, PRINT, TOOLS, FLAT, simplify, drawings, crew, busy, last, drawn, made, was, remember, LIGHT, FAR, wide, styled, twins, twice, one, two, skins, TOON;
  var init_art = __esm({
    "art.js"() {
      T = __toESM(require_three());
      init_flat();
      ARTS = ["regular", "comic", "toon", "mainstreet"];
      line = { share: { value: 21e-4 }, most: { value: 42e-4 } };
      LOOK = {
        // how wide the outline is, how much heavier it gets underneath, and what happens to the flat paint. key: 1 facing the sun, -1 facing away. seen: 0 in a cast shadow
        comic: { ink: 526092, wide: 1.75, lean: 0.6, code: `
    float near_ = 1. - smoothstep(.0016, .0024, metre), body = SKIN, stroke = abs(fract(dot(spot, vec2(.8, -.6)) / 6.5) - .5) * 2., edge = mix(.42, .1, body), band = mix(.3, .16, body);
    float shaded = max(max(cut(edge - key), 1. - seen), sideNose), r = clamp((edge + band - key) / band, 0., 1.) * .6, dots = near_ * (1. - step(.999, 1. - r)) * (1. - smoothstep(r - .16, r + .16, length(fract(mat2(.7071, -.7071, .7071, .7071) * spot / 5.5) - .5))); // dots carry the shadow's edge into the light, as in print
    float black = cut(mix(.06, -.6, body) + .55 * (1. - body) * (1. - smoothstep(.02, .09, bright(paint))) - 1.35 * max(facing - .3, 0.) + near_ * .34 * (stroke - .5) - key); // solid blacks, feathered with tapering pen strokes
    vec3 low = shadow(paint); paint = mix(paint, low, max(shaded, dots)); paint = mix(paint, INK, black * (1. - eye) * (1. - inner)); // no solid black on a face
    paint = mix(paint, mix(min(paint * 1.3 + .1, vec3(1.)), vec3(1.), smoothstep(.3, .7, metal)), gloss * (1. - shaded)); paint = mix(paint, INK, (1. - eye) * (1. - smoothstep(.8, 1.8, facing / (fwidth(facing) + 1e-4))) * step(facing, .4) * near_ * (1. - inner)); paint = mix(paint, INK, pen * (1. - eye)); paint *= 1. - .62 * inkNose;` },
        toon: { ink: 1182224, wide: 1.5, lean: 0, code: `
    float shaded = max(cut(mix(.3, .1, SKIN) - key), sideNose); paint = mix(paint, mix(paint, shadow(paint), .8), shaded * (1. - eye)); paint = mix(paint, min(paint * 1.5 + .22, vec3(1.)), gloss * (1. - shaded)); paint = mix(paint, INK, pen * (1. - eye)); paint *= 1. - .55 * inkNose;` },
        mainstreet: { ink: 2432026, wide: 4, lean: 0.25, code: `
    float dim = smoothstep(-.12, .12, .06 - key); paint = mix(paint, paint * vec3(.8, .7, .68), dim * .6); paint = mix(paint, INK, pen);` }
        // flat paint: every highlight and line is already on the picture
      };
      NOIR = { classic: null, steel: "#6a7685", neon: "#00d8eb", pulp: "#e8ac1f" };
      PRINT = `
    float near_ = 1. - smoothstep(.0016, .0024, metre); vec3 q_ = pow(clamp(paint, 0., 1.), vec3(1. / 2.2)); float tone = dot(q_, vec3(.299, .587, .114)), top_ = max(q_.r, max(q_.g, q_.b)), low_ = min(q_.r, min(q_.g, q_.b)), full = (top_ - low_) / max(top_, .001), gap = max(top_ - low_, .001);
    float hue = q_.r >= top_ ? (q_.g - q_.b) / gap : q_.g >= top_ ? 2. + (q_.b - q_.r) / gap : 4. + (q_.r - q_.g) / gap, flesh = max(SKIN > .9 ? 1. : 0., inkSkin.r > 0. ? 1. - smoothstep(.12, .2, length(q_ / max(top_, .001) - inkSkin)) : inner); // hue: 0 red, 2 green, 4 blue
    float need = mix(mix(1.08, -.12, smoothstep(.27, .84, tone)), tone < .17 ? 1.1 : mix(.6, .1, smoothstep(.16, .7, tone)), flesh), light = seen > .5 ? key : min(key, -.3); // how much light it takes to come out white: a white shirt hardly any, a black coat more than there is
    need += grain * (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .5; float black = cut(need - light), rim = cut(.34 - facing);
    float r_ = clamp((need + .34 - light) / .34, 0., 1.) * .62 * (1. - flesh * .35) * near_ * dots * step(tone, .97); black = max(black, step(.2, r_) * (1. - smoothstep(r_ - .16, r_ + .16, length(fract(mat2(.7071, -.7071, .7071, .7071) * spot / 5.5) - .5)))); // dots carry the shadow into the light
    float red = step(mix(.24, .13, step(.8, full)), q_.r) * step(mix(.62, .5, smoothstep(.5, .7, q_.r)), full) * step(abs(hue), .2) * (1. - eye) * (1. - flesh * step(-.08, hue - inkSkinHue * .5)), other = spotInk * step(.28, full) * step(.16, tone) * step(min(abs(hue - inkHue), 6. - abs(hue - inkHue)), .95) * step(hue < -.6 || hue > .6 ? 0. : 1., step(-.6, inkHue) * step(inkHue, .6)) * (1. - flesh) * (1. - red);
    vec3 dark = mix(INK, inkFour, steelInk * cut(light - need + .5) * step(.14, tone) * step(.5, seen)); paint = mix(vec3(1.), dark, black);
    float deep = cut(mix(.42, .02, smoothstep(.1, .42, top_)) - light); paint = mix(paint, mix(CRIMSON, INK, deep), red); paint = mix(paint, mix(inkFour, INK, deep), other);
    float dull = max(black, 0.) * (1. - max(red, other)); paint = mix(paint, vec3(1.), max(rim * cut(light - .12), gloss) * dull * (1. - flesh)); paint = mix(paint, inkFour, spotInk * rim * cut(-.1 - key) * (1. - flesh)); // a hard white edge where the light catches, and the fourth ink as a lamp behind
    paint = mix(paint, vec3(step(.5, tone)), eye); paint = mix(paint, mix(INK, vec3(1.), PENLIGHT * dull * step(.05, light)), pen * (1. - eye)); paint = mix(paint, INK, step(.5, inkNose)); if (bright(totalEmissiveRadiance) > .06) paint = CRIMSON;`;
      TOOLS = `float cut(float v) { float w = max(fwidth(v), 1e-4) * .75; return smoothstep(-w, w, v); }
  float bright(vec3 c) { return dot(c, vec3(.3, .59, .11)); } float eye = 0.;
  float rich(vec3 c) { float m = max(c.r, max(c.g, c.b)); return (m - min(c.r, min(c.g, c.b))) / max(m, .001); }
  vec3 vivid(vec3 c) { float l = bright(c); float h = (c.g - c.b) / max(c.r - c.b, .001), tan_ = smoothstep(.08, .2, h) * (1. - smoothstep(.44, .54, h)) * step(c.g, c.r) * step(c.b, c.g); c = max(mix(vec3(l), c, 1. + mix(BOLD, TAN, tan_) * smoothstep(.08, .3, rich(c))), 0.); return c * min(GAIN, 1. / max(max(c.r, max(c.g, c.b)), .001)); }
  vec3 shadow(vec3 c) { return c * mix(mix(vec3(.48, .5, .82), vec3(.42, .5, .66), smoothstep(.05, .5, rich(c))), vec3(.64, .4, .5), smoothstep(.06, .32, (c.r - c.g) / max(c.r, .001))); } // greys, greens and blues go cool, skin and leather go deep and warm`;
      FLAT = [
        ["texture(weave, vec3(vU, floor(vKind.x + .5)))", "drawnCloth()", `vec4 drawnCloth() { if (vWhat > 2.5) { eye = 1.; return vec4(1. / 1.12, 0., .5, .5); } vec3 p = vec3(vU, floor(vKind.x + .5)); float fine = max(length(dFdx(vU)), length(dFdy(vU))), k = clamp(.04 + fine * 30., .04, .5); vec4 w = texture(weave, p, 1.5 * (1. - smoothstep(.002, .005, fine))); return vec4(mix(.62, .9, smoothstep(.7 - k * .4, .7 + k * .4, w.r)), smoothstep(.5 - k, .5 + k, w.g), .5, .5); }`],
        ["texture2D(tone, at)", "drawnSkin(at)", `vec4 drawnSkin(vec2 at) { vec3 flat_ = min(textureLod(tone, vec2(.3, .6), 4.).rgb * 1.12, 1.), w = texture2D(tone, at, 2.5).rgb; if (vNose.z > .5 && vNose.z < 1.5) return vec4(flat_, 1.); vec2 m = (at - vec2(.4028, .4965)) / vec2(.0195, .031); float dark = cut(.36 - bright(w) / bright(flat_)); // brow to mouth sits in the same place on every skin
    vec3 c = mix(flat_, flat_ * .22, dark); c = mix(c, flat_ * LIPS, cut(1. - length(m))); return vec4(mix(c, flat_ * vec3(.2, .08, .1), cut(.075 - abs(m.x + .08 + m.y * m.y * .25)) * step(abs(m.y), 1.05)), 1.); }`],
        ["texture2D(stub, at).r", "drawnStub(at)", `float drawnStub(vec2 at) { return .5 * cut(texture2D(stub, at, 4.).r - .22); }`],
        ["texture(bits, vec3(vU, floor(vKind.x + .5)))", "drawnPart()", `vec4 drawnPart() { vec3 p = vec3(vU, floor(vKind.x + .5)); if (vC2.x < .5) { vec4 w = texture(bits, p); float m = max(w.r, max(w.g, w.b)), s = (m - min(w.r, min(w.g, w.b))) / max(m, .01); eye = 1.; return vec4(m < .22 ? vec3(.03) : mix(vec3(.98), min(w.rgb * 1.5, 1.), cut(s - .3)), w.a); }
    vec4 w = texture(bits, p, 2.6); return vec4(vec3(mix(1.02, 1.32, cut(dot(w.rgb, vec3(.299, .587, .114)) * vKind.z - .8)) / vKind.z), w.a); }`]
      ];
      simplify = (s, face2) => {
        let f = s.fragmentShader, add = "";
        for (const [from, to, code] of FLAT) if (f.includes(from) && !(face2 && /tone|stub/.test(from))) {
          f = f.replace(from, to);
          add += code + "\n";
        }
        s.fragmentShader = f.replace("void main() {", add + "void main() {");
      };
      drawings = { comic: /* @__PURE__ */ new WeakMap(), toon: /* @__PURE__ */ new WeakMap(), mainstreet: /* @__PURE__ */ new WeakMap() };
      crew = [];
      busy = /* @__PURE__ */ new WeakMap();
      last = 0;
      drawn = (object) => {
        const l = [];
        object.traverse((m) => m.isMesh && [m.material].flat().forEach((x) => busy.has(x) && l.push(busy.get(x))));
        return Promise.all(l);
      };
      made = /* @__PURE__ */ new WeakMap();
      was = /* @__PURE__ */ new WeakMap();
      remember = (base, key2, make) => {
        let m = made.get(base);
        if (!m) {
          made.set(base, m = {});
          base.addEventListener("dispose", () => {
            for (const style of Object.values(m)) style.dispose();
          });
        }
        return m[key2] ??= make();
      };
      LIGHT = `{ vec3 sunWay = normalize(vec3(-.4, .7, .6)), paint = vivid(diffuseColor.rgb); float sun = 0., sky = bright(ambientLightColor), bare = max(bright(diffuseColor.rgb), .004);
  #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float l = bright(directionalLights[i].color); if (l > sun) { sun = l; sunWay = directionalLights[i].direction; } }
  #endif
  #if NUM_HEMI_LIGHTS > 0
    for (int i = 0; i < NUM_HEMI_LIGHTS; i++) sky += bright(hemisphereLights[i].skyColor + hemisphereLights[i].groundColor) * .5;
  #endif
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    sky += bright(getIBLIrradiance((viewMatrix * vec4(0., .7, .7, 0.)).xyz));
  #endif
  float direct = bright(reflectedLight.directDiffuse) / bare * PI, key = dot(normal, sunWay), facing = abs(dot(normal, normalize(vViewPosition))), hit = max(key, 0.) * sun; // only the sun decides what is lit; everything else sets how bright the page is
  float seen = sun > 0. && key > .08 ? cut(direct / max(hit, .001) - .45) : 1., level = clamp(pow((sky + sun * .8 + max(direct - hit, 0.)) / 1.8, .5), .28, 1.), metre = max(length(dFdx(vRest)), length(dFdy(vRest))), pen = 0., side_ = fwidth(vHem); if (side_ > 1e-5 && eye < .5) pen = 1. - smoothstep(-.5, .5, (1. - vHem) / side_ - clamp(HEM / metre, .6, 3.)); pen *= min(1., HEM / metre / .6); // thinner than a pixel: fainter, not wider. Hems, collars, cuffs and belts, the same width whatever the triangle
  float inkNose = 0., sideNose = 0., quiet = 0., inner = 0.; if (vNose.z > 1.5) { float a = vNose.x, b = vNose.y, out_ = vNose.z - 3., px = length(fwidth(vNose.xy)), skin_ = smoothstep(.05, .2, (paint.r - paint.b) / max(paint.r, .01)) * smoothstep(.12, .3, paint.r), far = 1. - smoothstep(.1, .22, px);
    sideNose = skin_ * far * cut(out_ - .1) * cut(-.24 - .25 * a * a - b) * cut(.5 - abs(a)); // a nose is hardly drawn: a little shade under the tip, two small soft nostrils, and nothing else
    float hole = 1. - length((vec2(abs(a) - .25, b + .33 + (abs(a) - .25) * .35)) / vec2(.13, .055)); inkNose = skin_ * far * cut(hole) * cut(out_ - .07);
    quiet = (1. - smoothstep(.5, .7, abs(a))) * smoothstep(-.6, -.45, b) * (1. - smoothstep(.45, .7, b)); inner = skin_ * (1. - smoothstep(1.9, 2.4, abs(a))) * smoothstep(-2.5, -2.1, b) * (1. - smoothstep(1.7, 2.1, b)); }
  float gloss = (1. - eye) * smoothstep(.2, .5, metal + step(roughnessFactor, .385) * .5) * cut(dot(normal, normalize(sunWay + normalize(vViewPosition))) - .972); vec2 ndc = vClip.xy / vClip.w, spot = (ndc - vAnchor) / max(vec2(dFdx(ndc.x), dFdy(ndc.y)), 1e-6); // the pattern is printed on the page, and moves along with its person
`;
      FAR = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide };
      wide = (art) => LOOK[art]?.wide || 1;
      styled = (base, art, face2, own, noir, flesh) => remember(base, JSON.stringify([art, noir, own, flesh]), () => {
        const m = base.clone(), L = LOOK[art], c = new T.Color(noir ? 0 : L.ink), four = new T.Color(noir?.ink || 0), hsl = four.getHSL({}, T.SRGBColorSpace), ours = /^skin/.test(base.name);
        m.toneMapped = false;
        m.envMapIntensity = 1;
        m.shadowSide = base.shadowSide ?? FAR[base.side];
        m.side = T.DoubleSide;
        if (m.map) own === "toon" && art !== "comic" || busy.set(m, flatten(base.map, base.alphaTest > 0, own ? "comic" : art, own ? null : face2?.()).then((t) => m.map = t));
        m.onBeforeCompile = (s, r) => {
          s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "");
          base.onBeforeCompile(s, r);
          simplify(s, ours && art === "mainstreet");
          Object.assign(s.uniforms, { inkShare: line.share, inkMost: line.most }, noir && { inkFour: { value: four }, inkSkin: { value: new T.Vector3(...flesh?.slice(0, 3) || [0, 0, 0]) }, inkSkinHue: { value: flesh?.[3] || 0.35 }, inkHue: { value: hsl.h > 0.9 ? hsl.h * 6 - 6 : hsl.h * 6 }, steelInk: { value: +(!!noir.ink && hsl.s < 0.2) }, spotInk: { value: +(!!noir.ink && hsl.s >= 0.2) }, dots: { value: +noir.dots }, grain: { value: +noir.grain } });
          s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 ${art === "comic" ? "calm" : "cel"}; attribute float hem; attribute vec3 nose, rim; uniform float inkShare, inkMost; varying float vHem, vHull; varying vec3 vRest, vNose, vNoseX; varying vec4 vClip; varying vec2 vAnchor;`).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = " + (art === "comic" ? "calm" : "cel") + ";").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vHem = hem; vNose = nose; { vec3 x_ = vec3(1., 0., 0.);\n#ifdef USE_SKINNING\n x_ = (bindMatrixInverse * (boneMatX * skinWeight.x + boneMatY * skinWeight.y + boneMatZ * skinWeight.z + boneMatW * skinWeight.w) * bindMatrix * vec4(x_, 0.)).xyz;\n#endif\n vNoseX = normalMatrix * x_; }").replace("#include <project_vertex>", `#include <project_vertex>
vHull = 0.;
#ifndef USE_INSTANCING
  if (gl_InstanceID == 1) { vHull = 1.; vec3 out_ = rim;
#ifdef USE_SKINNING
 out_ = (bindMatrixInverse * (boneMatX * skinWeight.x + boneMatY * skinWeight.y + boneMatZ * skinWeight.z + boneMatW * skinWeight.w) * bindMatrix * vec4(out_, 0.)).xyz;
#endif
    float pen_ = length(rim); out_ = normalize(normalMatrix * out_ + 1e-9); float metres_ = 2. * gl_Position.w / projectionMatrix[1][1]; mvPosition.xyz += out_ * pen_ * (1. + ${L.lean.toFixed(3)} * dot(out_, vec3(.35, -.85, 0.))) * ${L.wide.toFixed(3)} * min(inkMost, inkShare * metres_); gl_Position = projectionMatrix * mvPosition; }
#endif
vClip = gl_Position; vec4 home_ = projectionMatrix * modelViewMatrix * vec4(0., 0., 0., 1.); vAnchor = home_.w > .01 ? home_.xy / home_.w : vec2(0.);`);
          s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
#define HEM ${art === "mainstreet" ? ".0055" : ".0032"}
${ours ? "#define WHAT\nvarying float vWhat;" : ""}
#define BODY (vHull < .5)
#define SKIN ${ours ? "float(vWhat < .5)" : base.map ? ".7" : "0."}
#define GAIN ${art === "toon" ? "1.45" : art === "mainstreet" ? "1.1" : "1.2"}
#define BOLD ${ours && art === "mainstreet" ? ".08" : ours ? "(vWhat < .5 ? -.22 : .16)" : base.map ? art === "toon" ? ".25" : ".15" : ".16"}
#define TAN ${!ours && base.map ? art === "toon" ? "-.3" : "-.15" : "BOLD"}
#define LIPS ${/_female/.test(base.name) ? "vec3(.82, .3, .38)" : "vec3(.78, .5, .5)"}
#define INK vec3(${c.toArray().map((n) => n.toFixed(4))})
${noir ? `#define CRIMSON vec3(${new T.Color("#dc143c").toArray().map((n) => n.toFixed(5))})
#define PENLIGHT ${base.map ? "0." : "1."}
uniform vec3 inkFour, inkSkin; uniform float inkSkinHue, inkHue, steelInk, spotInk, dots, grain;
` : ""}varying float vHem, vHull; varying vec3 vRest, vNose, vNoseX; varying vec4 vClip; varying vec2 vAnchor;
${TOOLS}`).replace("#include <clipping_planes_fragment>", `if (vHull > .5 ? gl_FrontFacing : ${base.side === T.FrontSide} && !gl_FrontFacing) discard;
#include <clipping_planes_fragment>`).replace("#include <alphahash_fragment>", "#include <alphahash_fragment>\nif (vHull > .5) { gl_FragColor = vec4(INK, " + (base.alphaTest > 0 ? "diffuseColor.a" : "1.") + ");\n#include <colorspace_fragment>\n#include <fog_fragment>\nreturn; }").replace("#include <lights_fragment_maps>", "").replace("#include <lights_physical_fragment>", "float metal = metalnessFactor; metalnessFactor = 0.;\n#include <lights_physical_fragment>").replace("#include <opaque_fragment>", `${LIGHT}${base.map && !(base.alphaTest > 0) ? "pen = max(pen, cut(.5 - diffuseColor.a)); " : ""}pen *= 1. - quiet; ${noir ? PRINT : L.code}
outgoingLight = ${noir ? "paint" : "paint * level + totalEmissiveRadiance"}; }
#include <opaque_fragment>`);
        };
        m.customProgramCacheKey = () => [art, !!noir, ours, !!base.map, /_female/.test(base.name), base.side, base.customProgramCacheKey()].join();
        return m;
      });
      twins = /* @__PURE__ */ new WeakMap();
      twice = (g) => {
        let t = twins.get(g);
        if (!t) {
          t = Object.assign(new T.InstancedBufferGeometry(), { index: g.index, attributes: g.attributes, groups: g.groups, userData: g.userData, instanceCount: 2 });
          g.addEventListener("dispose", () => t.dispose());
          twins.set(g, t);
        }
        return t;
      };
      one = (...a) => a[4].instanceCount = 1;
      two = (...a) => a[4].instanceCount = 2;
      skins = /* @__PURE__ */ new WeakMap();
      TOON = { head: 1.42, hand_l: 1.22, hand_r: 1.22, foot_l: 1.14, foot_r: 1.14 };
    }
  });

  // faces.js
  function traits(l, chance, t = {}) {
    if (typeof t === "string") t = { face: t };
    if (!FACES.includes(t.face)) throw new Error(`toon must be one of ${FACES.join(", ")}, or { face: 'sitcom', ... }`);
    const girl = l.sex === "f", old = (l.age ?? 0.5) > 0.62, r = (k, a, b) => +mix(a, b, chance(k)).toFixed(3), one2 = (k, list) => list[Math.floor(chance(k) * list.length)];
    const all = t.face === "sitcom" ? {
      tall: r("tall", 0.96, 1.12),
      jaw: girl ? r("jaw", 0.8, 0.98) : r("jaw", 0.92, 1.3),
      cheeks: r("cheeks", 0.96, 1.14),
      brow: r("brow", 0.94, 1.06),
      top: r("top", 0.95, 1.06),
      chin: girl ? r("chin", 0, 0.2) : r("chin", 0, 0.55),
      nose: one2("nose", girl ? ["button", "small", "wedge", "bulb"] : ["bulb", "long", "hook", "wedge", "broad"]),
      noseSize: girl ? r("noseSize", 0.7, 0.95) : r("noseSize", 0.85, 1.25),
      eyes: girl ? r("eyes", 0.98, 1.15) : r("eyes", 0.82, 1.04),
      lids: r("lids", 0.3, 0.72),
      bags: old || chance("bags") < 0.4,
      mouth: one2("mouth", ["flat", "smirk", "frown", "smile", "smile"]),
      lines: old || !girl && chance("lines") < 0.3,
      brows: girl ? r("brows", 0.5, 0.8) : r("brows", 0.9, 1.7),
      tilt: r("tilt", -0.16, 0.2)
    } : { tall: r("tall", 1.12, 1.42), jaw: r("jaw", 0.74, 1.04), cheeks: r("cheeks", 0.84, 1.02), brow: r("brow", 0.92, 1.1), top: r("top", 0.86, 1.12), chin: r("chin", 0, 0.3), nose: one2("nose", ["small", "button", "small", "long", "bulb"]), noseSize: r("noseSize", 0.7, 1), eyes: r("eyes", 0.86, 1.06), lids: chance("sleepy") < 0.35 ? r("lids", 0.35, 0.6) : 1, bags: chance("bags") < 0.75, mouth: one2("mouth", ["wavy", "wavy", "flat", "teeth", "frown"]), lines: old || chance("lines") < 0.3, brows: girl ? r("brows", 0.5, 0.9) : r("brows", 0.9, 1.6), tilt: r("tilt", -0.22, 0.22), oneBrow: !girl && chance("oneBrow") < 0.3 };
    if (t.mouth !== void 0 && !["teeth", "flat", "smile", "frown", "smirk", "wavy"].includes(t.mouth)) throw new Error("mouth must be teeth, flat, smile, frown, smirk or wavy");
    for (const k of Object.keys(t)) if (!(k in all) && !["face", "girl", "oneBrow"].includes(k)) throw new Error(`A toon face has no "${k}". It has ${Object.keys(all).join(", ")}`);
    if (t.nose && !NOSES[t.nose]) throw new Error(`nose must be one of ${Object.keys(NOSES).join(", ")}`);
    return { girl, ...all, ...t };
  }
  function redraw2(g, eyes, t, { bone, own, hair = "3a2a1e", detail = 2 }) {
    const A = g.attributes, N2 = A.position.count, was2 = g.userData.rest || A.position.array, p = Float32Array.from(was2), n = new Float32Array(N2 * 3), w = eyes.wide, kind = (i) => A.kind.getX(i), skin = (i) => kind(i) < 1, E = new Float32Array(N2);
    for (let i = 0; i < N2; i++) {
      for (let j = 0; j < 3; j++) n[i * 3 + j] = A.normal.getComponent(i, j);
      for (let j = 0; j < 4; j++) if (A.skinIndex.getComponent(i, j) === bone) E[i] += A.skinWeight.getComponent(i, j);
    }
    const eyeY = (eyes.l[1] + eyes.r[1]) / 2, front = eyes.l[2];
    let chin = eyeY;
    for (let i = 0; i < N2; i++) if (skin(i) && E[i] > 0.5 && Math.abs(p[i * 3]) < 0.4 * w && p[i * 3 + 2] > front - 0.3 * w) chin = Math.min(chin, p[i * 3 + 1]);
    const crown = eyeY + 3.7 * w, high = crown - chin, mid = front - 2.7 * w;
    const bend = (x, y, z, e = 1) => {
      const s = (y - chin) / high, up2 = step(-0.35, 0.02, s) * e, W = along([t.jaw, t.jaw, t.cheeks, t.cheeks, t.brow, mix(t.brow, t.top, 0.5), t.top], s), low2 = step(0.3, 0.02, s) * step(-0.3, 0, s) * step(mid, front, z);
      return [x * mix(1, W, up2), y + Math.max(0, y - chin) * (t.tall - 1) * e - low2 * t.chin * 0.55 * w * e, z + (z - mid) * (mix(1, W, 0.35) - 1) * up2 + low2 * t.chin * 0.35 * w * e];
    };
    for (let i = 0; i < N2; i++) if (E[i] > 0) {
      const q = bend(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], E[i]);
      p[i * 3] = q[0];
      p[i * 3 + 1] = q[1];
      p[i * 3 + 2] = q[2];
    }
    const at2 = bend(...eyes.l), Y0 = at2[1], tip2 = (bend(...eyes.nose)[1] - Y0) / w, foot = (bend(0, chin, front)[1] - Y0) / w, lip = mix(tip2, foot, 0.4);
    const usual = [front / w + 0.77, -0.03, -0.01, 0, -0.13, 0.01, -0.03, -0.02].map((v) => v * w);
    const basis = (X2, Y) => [1, Y, Y * Y, Y * Y * Y, X2 * X2, X2 * X2 * Y, X2 * X2 * Y * Y, X2 ** 4], K = 8, M7 = Array.from({ length: K }, () => new Float64Array(K + 1));
    let bare = 0;
    for (let i = 0; i < N2; i++) {
      if (E[i] < 0.5 || own(kind(i))) continue;
      const X2 = p[i * 3] / w, Y = (p[i * 3 + 1] - Y0) / w, a = Math.abs(X2), k = skin(i) ? 1 : kind(i) >= 200 && Y > 0.5 && Math.abs(p[i * 3 + 2] - front - 0.7 * w) < 0.6 * w ? 0.1 : 0;
      if (!k) continue;
      if (k === 1 && a < 0.9 && Y > 0.35 && Y < 0.9) bare++;
      const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1;
      if (n[i * 3 + 2] < 0.3 * l || a > 2.3 || Y > 2.2 || Y < foot + 0.25 || p[i * 3 + 2] < front - 2 * w || a < 0.85 && Y < 0.5 && Y > tip2 - 0.5 || Math.hypot((a - 1) / 0.85, Y / 0.65) < 1 || a < 1.05 && Math.abs(Y - lip) < 0.62) continue;
      const b = basis(X2, Y), z = p[i * 3 + 2] - usual.reduce((s, v, j) => s + v * b[j], 0);
      for (let r = 0; r < K; r++) {
        for (let c = 0; c < K; c++) M7[r][c] += k * b[r] * b[c];
        M7[r][K] += k * b[r] * z;
      }
    }
    [2, 4, 10, 22, 22, 50, 110, 220].forEach((v, r) => M7[r][r] += v);
    for (let c = 0; c < K; c++) {
      let b = c;
      for (let r = c; r < K; r++) if (Math.abs(M7[r][c]) > Math.abs(M7[b][c])) b = r;
      [M7[c], M7[b]] = [M7[b], M7[c]];
      for (let r = 0; r < K; r++) if (r !== c) {
        const f = M7[r][c] / M7[c][c];
        for (let q = c; q <= K; q++) M7[r][q] -= f * M7[c][q];
      }
    }
    const F = M7.map((r, i) => usual[i] + r[K] / r[i]);
    const deep = (X2, Y) => {
      const b = basis(X2, Y);
      let z = 0;
      for (let i = 0; i < K; i++) z += F[i] * b[i];
      return z;
    }, facing = (X2, Y) => {
      const e = 0.05, x = -(deep(X2 + e, Y) - deep(X2 - e, Y)) / (2 * e * w), y = -(deep(X2, Y + e) - deep(X2, Y - e)) / (2 * e * w), l = Math.hypot(x, y, 1);
      return [x / l, y / l, 1 / l];
    };
    const wild = t.face === "wacky", plain2 = new Float32Array(N2), gone = new Uint8Array(N2);
    let cheek = -1, best2 = 9, veil = 0, hairy = 0;
    const worn = [];
    for (let i = 0; i < N2; i++) {
      const X2 = p[i * 3] / w, Y = (p[i * 3 + 1] - Y0) / w, a = Math.abs(X2), z = p[i * 3 + 2];
      if (E[i] < 0.5 || a > 2.5 || Y > 2.3 || Y < foot) continue;
      const k = (1 - step(1.75, 2.3, a)) * step(foot + 0.2, foot + 0.75, Y) * (1 - step(1.5, 2.1, Y));
      if (skin(i) && z > deep(X2, Y) - 1.5 * w) {
        plain2[i] = +(k > 0.02);
        gone[i] = +(k > 0.999);
        if (k) {
          p[i * 3 + 2] = mix(z, deep(X2, Y), k);
          const f = facing(X2, Y);
          for (let j = 0; j < 3; j++) n[i * 3 + j] = mix(n[i * 3 + j], f[j], k);
        }
        const d = Math.hypot(a - 1.1, Y + 1.2);
        if (d < best2) {
          best2 = d;
          cheek = i;
        }
      } else if (!skin(i) && kind(i) >= 200 && z > deep(X2, Y) - 0.4 * w) {
        if (a < 0.4 && Math.abs(Y - tip2) < 0.4) veil++;
        worn.push([i, X2, Y, a]);
      } else if (!skin(i) && kind(i) < 200 && a < 1.7 && Y < tip2 + 0.5 && z > deep(X2, Y) - 0.5 * w) {
        p[i * 3 + 2] += 0.16 * w;
        if (a < 0.5 && Y > lip - 0.1) hairy++;
      }
    }
    const cowl = !bare;
    for (const [i, X2, Y, a] of worn) {
      if (!cowl && Math.abs(Y) < 1.2) {
        if (wild) {
          const k = 1 + 0.4 * (1 - step(0.8, 1.2, Math.abs(Y))) * (1 - step(1.7, 2.4, a));
          if (a > 0.95) p[i * 3] = Math.sign(X2) * (0.95 + (a - 0.95) * k) * w;
          p[i * 3 + 1] = Y0 + Y * k * w;
        }
        p[i * 3 + 2] += t.eyes * w * (wild ? 0.5 : 0.12);
      }
      if (a < 2 && Y > foot + 0.3 && Y < 1.75) p[i * 3 + 2] = Math.max(p[i * 3 + 2], deep(X2, Y) + 0.12 * w);
    }
    if (cheek < 0) return null;
    const P = [], Nn = [], C = [], pens = [], from = [], ix = [];
    const put3 = (q, f, c, pen = 0, like = cheek) => {
      P.push(...q);
      Nn.push(...f);
      C.push(c);
      pens.push(pen);
      from.push(like);
      return N2 + pens.length - 1;
    };
    const on = (X2, Y, lift = 0.03) => {
      const f = facing(X2, Y), z = deep(X2, Y);
      return [[X2 * w + f[0] * lift * w, Y0 + Y * w + f[1] * lift * w, z + f[2] * lift * w], f];
    };
    const smooth2 = (l, k = 3 + detail) => {
      if (l.length < 3) return l;
      const o = [];
      for (let i = 0; i < l.length - 1; i++) {
        const [a, b, c, d] = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]];
        for (let j = 0; j < k; j++) {
          const s = j / k;
          o.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * s + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * s * s + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * s * s * s)));
        }
      }
      o.push(l.at(-1));
      return o;
    };
    const stroke = (l, wide2, c = INK, place = on, lift = 0.045) => {
      l = smooth2(l);
      let old;
      l.forEach((q, i) => {
        const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = i / (l.length - 1), W = (Array.isArray(wide2) ? along(wide2, s) : wide2 * (0.35 + 0.65 * Math.sin(Math.PI * clamp(s, 0.06, 0.94)))) / 2, x = -(b[1] - a[1]) / d * W, y = (b[0] - a[0]) / d * W, now = [put3(...place(q[0] + x, q[1] + y, lift), c), put3(...place(q[0] - x, q[1] - y, lift), c)];
        if (old) ix.push(old[0], old[1], now[0], now[0], old[1], now[1]);
        old = now;
      });
    };
    const patch = (l, c, lift = 0.035, place = on) => {
      l = smooth2([...l, l[0]]).slice(0, -1);
      const m2 = [0, 1].map((j) => l.reduce((s, q) => s + q[j], 0) / l.length), mid_ = put3(...place(...m2, lift), c);
      let old;
      for (const k of [0.4, 0.75, 1]) {
        const now = l.map((q) => put3(...place(mix(m2[0], q[0], k), mix(m2[1], q[1], k), lift), c));
        now.forEach((a, i) => {
          const b = now[(i + 1) % l.length];
          if (!old) ix.push(mid_, b, a);
          else ix.push(old[i], old[(i + 1) % l.length], a, a, old[(i + 1) % l.length], b);
        });
        old = now;
      }
    };
    const brown = hex(hair).map((v) => v * 0.75), low = t.girl ? [0.42, 0.05, 0.06] : null, seam = 0.055, both = (f) => {
      f(1);
      f(-1);
    };
    {
      const near = [];
      for (let i = 0; i < N2; i++) if (plain2[i]) near.push([p[i * 3] / w, (p[i * 3 + 1] - Y0) / w, i]);
      const cols = 8 + 4 * detail, rows = 9 + 4 * detail, y0 = foot + 0.66, y1 = cowl ? -0.2 : 1.58;
      let old;
      for (let r = 0; r <= rows; r++) {
        const Y = mix(y0, y1, r / rows), now = [];
        for (let c = 0; c <= cols; c++) {
          const X2 = mix(-1.84, 1.84, c / cols);
          let b = cheek, d = 9;
          for (const q of near) {
            const e = (q[0] - X2) ** 2 + (q[1] - Y) ** 2;
            if (e < d) {
              d = e;
              b = q[2];
            }
          }
          now.push(put3(...on(X2, Y, 0), null, 0, b));
        }
        if (old) for (let c = 0; c < cols; c++) ix.push(old[c], old[c + 1], now[c], now[c], old[c + 1], now[c + 1]);
        old = now;
      }
    }
    const S = wild ? { x: 0.95, rx: 0.93 * t.eyes, ry: 0.97 * t.eyes, rz: 0.62 * t.eyes, sunk: 0.1, pupil: 0.12 } : { x: 0.92, rx: 0.6 * t.eyes, ry: (t.girl ? 0.47 : 0.43) * t.eyes, rz: 0.3, sunk: 0.07, pupil: 0.15 };
    const outside = (cx, S2) => {
      let z = deep(cx, 0);
      const I = g.index.array;
      for (let i = 0; i < I.length; i += 3) {
        const q = [I[i], I[i + 1], I[i + 2]];
        if (kind(q[0]) < 200 || own(kind(q[0])) || q.some((j) => E[j] < 0.5)) continue;
        const [a, b, c] = q.map((j) => [p[j * 3] / w, (p[j * 3 + 1] - Y0) / w, p[j * 3 + 2]]), d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (d < 1e-6) continue;
        for (const [u, v] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) {
          const X2 = cx + u * S2.rx, Y = v * S2.ry, e = ((X2 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d, f = ((b[0] - a[0]) * (Y - a[1]) - (X2 - a[0]) * (b[1] - a[1])) / d, t2 = a[2] + e * (b[2] - a[2]) + f * (c[2] - a[2]);
          if (e >= 0 && f >= 0 && e + f <= 1 && t2 < deep(X2, Y) + 0.9 * w) z = Math.max(z, t2 - S2.rz * w * Math.sqrt(1 - u * u - v * v) + 0.06 * w);
        }
      }
      return z;
    };
    both((s) => {
      const cx = s * S.x, base = cowl ? outside(cx, S) : deep(cx, 0) - S.sunk * w, ball = (u, v, k = 1) => {
        const q = Math.sqrt(Math.max(0, 1 - u * u - v * v)), f = [u / S.rx, v / S.ry, q / S.rz], l = Math.hypot(...f);
        return [[(cx + u * S.rx * k) * w, Y0 + v * S.ry * k * w, base + q * S.rz * k * w], f.map((c) => c / l)];
      }, over = (k) => (u, v, lift = 0) => {
        const l = Math.max(1, Math.hypot(u, v));
        return ball(u / l, v / l, k + lift);
      };
      const edge = (u) => mix(-0.15, 0.82, t.lids) + s * u * -0.12 * Math.sign(t.tilt || 1);
      const R = 3 + detail, G = 12 + 4 * detail, top = put3(...ball(0, 0), WHITE, 1);
      let old;
      for (let r = 1; r <= R; r++) {
        const a = Math.sin(r / R * Math.PI / 2), now = Array.from({ length: G }, (_, i) => put3(...ball(a * Math.cos(i / G * 2 * Math.PI), a * Math.sin(i / G * 2 * Math.PI)), WHITE, 1));
        now.forEach((q, i) => {
          const j = (i + 1) % G;
          if (!old) ix.push(top, q, now[j]);
          else ix.push(old[i], q, old[j], old[j], q, now[j]);
        });
        old = now;
      }
      for (let i = 0; i < G; i++) {
        const [a, b, m2] = [i, i + 1, i + 0.5].map((q2) => q2 / G * 2 * Math.PI), c = t.lids < 1 && !cowl && Math.sin(m2) > edge(Math.cos(m2)) ? null : WHITE, q = [a, b].flatMap((a2) => {
          const u = Math.cos(a2), v = Math.sin(a2), X2 = cx + u * S.rx, Y = v * S.ry;
          return [base, Math.min(base, deep(X2, Y) - 0.05 * w)].map((z) => put3([X2 * w, Y0 + Y * w, z], [u, v, 0], c, c ? 1 : 0.9));
        });
        ix.push(q[0], q[1], q[2], q[2], q[1], q[3]);
      }
      if (cowl) stroke(Array.from({ length: G + 1 }, (_, i) => [Math.cos(-i / G * 2 * Math.PI), Math.sin(-i / G * 2 * Math.PI)]), [seam / S.rx, seam / S.rx], INK, over(1), 0.02);
      else {
        const n2 = 14 + 6 * detail, rim = Array.from({ length: n2 + 1 }, (_, i) => {
          const a = -i / n2 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a);
          let lo = 0.5, hi = 1;
          for (let j = 0; j < 9; j++) {
            const k = (lo + hi) / 2, X2 = cx + c * k * S.rx, Y = q * k * S.ry;
            if (base + Math.sqrt(1 - k * k) * S.rz * w > deep(X2, Y) + 0.03 * w) lo = k;
            else hi = k;
          }
          return [cx + c * lo * S.rx * 1.02, q * lo * S.ry * 1.02];
        });
        stroke(rim, [seam, seam], INK, on, 0.05);
      }
      const look = wild ? [-s * 0.16, 0.02] : [-s * 0.08, 0], pr = S.pupil, dot = Array.from({ length: 10 }, (_, i) => {
        const a = -i / 10 * 2 * Math.PI;
        return [look[0] + Math.cos(a) * pr / S.rx, look[1] + Math.sin(a) * pr / S.ry];
      });
      patch(dot, INK, 0.02, over(1));
      if (cowl) return;
      if (t.lids < 1) {
        const k = 1.05, cols = 8 + 2 * detail, rows = 3, L = [];
        for (let i = 0; i <= cols; i++) {
          const u = mix(-0.995, 0.995, i / cols), top_ = Math.sqrt(Math.max(0, 1 - u * u)), from2 = Math.min(edge(u), top_);
          L.push(Array.from({ length: rows + 1 }, (_, j) => put3(...ball(u, mix(from2, top_, j / rows), k), null, 0.9)));
        }
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) ix.push(L[i][j], L[i + 1][j], L[i][j + 1], L[i][j + 1], L[i + 1][j], L[i + 1][j + 1]);
        stroke([-0.98, -0.5, 0, 0.5, 0.98].map((u) => [u, Math.min(edge(u), Math.sqrt(1 - u * u))]), wild ? 0.09 : t.girl ? 0.3 : 0.2, INK, over(k), 0.03);
      }
      if (t.girl) for (const [a, l] of wild ? [[0.95, 0.3], [0.65, 0.32], [0.35, 0.3]] : [[0.75, 0.26], [0.35, 0.28]]) {
        const u = Math.cos(a), v = Math.sin(a), c = [cx + s * u * S.rx, v * S.ry];
        stroke([c, [c[0] + s * l * 0.6, c[1] + l * 0.25], [c[0] + s * l, c[1] + l * 0.75]], [0.09, 0.07, 0.02]);
      }
      if (t.bags) stroke([[cx - s * S.rx * 0.7, -S.ry * 1.02 - 0.1], [cx, -S.ry * 1.22 - 0.12], [cx + s * S.rx * 0.75, -S.ry * 0.95 - 0.1]], seam * (wild ? 1 : 0.9));
      const y = S.ry + (wild ? 0.2 : 0.3), th = 0.13 * t.brows, wide2 = wild ? 0.72 : 0.68;
      if (!t.oneBrow) stroke([[cx - s * wide2 * 0.95, y - t.tilt * 1.1], [cx - s * 0.1, y + 0.12], [cx + s * wide2, y + t.tilt * 0.6 - 0.02]], [th * 0.8, th * 1.15, th * 0.45], brown, on, 0.07);
    });
    if (t.oneBrow && !cowl) {
      const y = S.ry + 0.12, th = 0.15 * t.brows;
      stroke([[-1.6, y - 0.05], [-0.8, y + 0.12], [0, y - 0.1 - Math.abs(t.tilt)], [0.8, y + 0.12], [1.6, y - 0.05]], [th * 0.5, th, th * 0.8, th, th * 0.5], brown, on, 0.07);
    }
    if (veil < 2) {
      const O = NOSES[t.nose], z = t.noseSize * (wild ? 0.85 : 1), y0 = -0.05, y1 = tip2 + 0.12 - (O.drop || 0) * z, rows = 6 + detail, caps = 3 + detail, G = 8 + 2 * detail, ring = (Y, W2, D2, down) => Array.from({ length: G + 1 }, (_, i) => {
        const a = Math.PI * (1 - i / G), c = Math.cos(a), q = Math.sin(a), k = down === void 0 ? step(0.3, 0.85, (Y - y0) / (y1 - y0)) : 1;
        return put3([W2 * c * w, Y0 + Y * w, deep(W2 * c, Y) + (D2 * q - 0.04) * w], ((f) => {
          const l = Math.hypot(...f) || 1;
          return f.map((v) => v / l);
        })([c / Math.max(W2, 0.05), down === void 0 ? 0.15 : -down * 2, q / Math.max(D2, 0.05)]), null, k * (hairy && down !== void 0 ? 0.15 : 1.5));
      });
      let old;
      const join_ = (now) => {
        if (old) for (let i = 0; i < G; i++) ix.push(old[i], now[i], old[i + 1], old[i + 1], now[i], now[i + 1]);
        old = now;
      };
      for (let r = 0; r <= rows; r++) {
        const s = r / rows;
        join_(ring(mix(y0, y1, s), along(O.wide, s) * z, along(O.out, s) * z));
      }
      const W = O.wide[2] * z, D = O.out[2] * z, h = Math.min(W, D) * 0.8;
      for (let r = 1; r <= caps; r++) {
        const a = r / caps * Math.PI / 2;
        join_(ring(y1 - h * Math.sin(a), W * Math.max(0.02, Math.cos(a)), D * Math.max(0.02, Math.cos(a)), Math.sin(a)));
      }
    }
    const wideM = wild ? 1.25 : t.girl ? 0.72 : 0.92, m = lip + (wild ? 0.05 : 0), ends = (y, k = 0.12) => both((s) => stroke([[s * (wideM - 0.02), y + 0.1], [s * (wideM + 0.08), y], [s * (wideM + 0.02), y - 0.1]], seam * 0.8));
    let under3 = m - 0.36;
    if (t.mouth === "teeth") {
      const top = [[-wideM, m + 0.12], [-wideM * 0.5, m + 0.03], [0, m + 0.01], [wideM * 0.5, m + 0.03], [wideM, m + 0.12]], bot = [[wideM * 0.8, m - 0.18], [wideM * 0.35, m - 0.3], [-wideM * 0.35, m - 0.3], [-wideM * 0.8, m - 0.18]];
      patch([...top, ...bot], WHITE, 0.04);
      stroke([...top, ...bot, top[0]], [seam, seam], INK, on, 0.06);
      for (let i = -3; i <= 3; i++) stroke([[i * wideM * 0.24, m + 0.02], [i * wideM * 0.24, m - 0.27 + Math.abs(i) * 0.03]], [0.022, 0.022], INK, on, 0.055);
      stroke([[-wideM * 0.8, m - 0.12], [0, m - 0.13], [wideM * 0.8, m - 0.12]], [0.022, 0.022], INK, on, 0.055);
      under3 = m - 0.5;
    } else {
      const K_ = { flat: [0, 0, 0, 0, 0], smile: [0.13, 0.01, -0.05, 0.01, 0.13], frown: [-0.12, 0.02, 0.06, 0.02, -0.12], smirk: [-0.04, -0.03, -0.01, 0.05, 0.16], wavy: [0.02, -0.09, 0.06, -0.07, 0.07] }[t.mouth], l = K_.map((y, i) => [mix(-wideM, wideM, i / 4), m + y]);
      if (low && !wild) {
        patch([[-wideM * 0.92, l[0][1]], [-wideM * 0.4, m + 0.15], [0, m + 0.09], [wideM * 0.4, m + 0.15], [wideM * 0.92, l[4][1]], [wideM * 0.45, m - 0.19], [0, m - 0.23], [-wideM * 0.45, m - 0.19]], [0.5, 0.09, 0.1], 0.036);
        under3 = m - 0.46;
      }
      stroke(l, [seam * 0.7, seam * 1.25, seam * 1.25, seam * 0.7], INK, on, 0.055);
      if (t.mouth === "smile" || t.mouth === "smirk") stroke([[wideM + 0.02, l[4][1] + 0.08], [wideM + 0.1, l[4][1] - 0.02], [wideM + 0.05, l[4][1] - 0.12]], seam * 0.8);
      if (t.mouth === "smile") stroke([[-wideM - 0.02, l[0][1] + 0.08], [-wideM - 0.1, l[0][1] - 0.02], [-wideM - 0.05, l[0][1] - 0.12]], seam * 0.8);
    }
    if (!t.girl || wild) stroke([[-0.26, under3 + 0.03], [0, under3 - 0.03], [0.26, under3 + 0.03]], seam * 0.8);
    if (t.lines) {
      both((s) => stroke([[s * 0.62, tip2 + 0.22], [s * 0.98, tip2 - 0.2], [s * 1.12, m + 0.28]], seam * 0.85));
      if (!cowl) for (const y of wild ? [1.75, 2] : [1.2, 1.42]) stroke([[-0.62, y], [0, y + 0.06], [0.62, y - 0.02]], seam * 0.7);
    }
    const n_ = pens.length, out = new T2.BufferGeometry(), all = N2 + n_;
    for (const [k, a] of Object.entries(A)) {
      if (/^(calm|rim|hem|nose|cel)$/.test(k)) continue;
      const z = a.itemSize, v = new a.array.constructor(all * z);
      v.set(k === "position" ? p : k === "normal" && a.array instanceof Float32Array ? n : a.array);
      for (let i = 0; i < n_; i++) {
        const o = (N2 + i) * z, c = C[i];
        if (k === "position") v.set(P.slice(i * 3, i * 3 + 3), o);
        else if (k === "normal") v.set(Nn.slice(i * 3, i * 3 + 3), o);
        else if (k === "skinIndex") v[o] = bone;
        else if (k === "skinWeight") v[o] = 1;
        else if (k === "work") v.set([32767, 0, 0, 32767], o);
        else if (c && k === "kind") v.set([300, 1, 0, 0], o);
        else if (c && (k === "c1" || k === "c2")) v.set(c, o);
        else if (!c || k === "uv") for (let j = 0; j < z; j++) v[o + j] = a.array[from[i] * z + j];
      }
      out.setAttribute(k, new T2.BufferAttribute(v, z, a.normalized));
    }
    const keep = [], X = g.index.array;
    for (let i = 0; i < X.length; i += 3) {
      const [a, b, c] = [X[i], X[i + 1], X[i + 2]];
      if (own(kind(a))) continue;
      if (gone[a] && gone[b] && gone[c]) continue;
      if (plain2[a] && plain2[b] && plain2[c]) {
        const v = (i2, j) => p[i2 * 3 + j], z = (v(b, 0) - v(a, 0)) * (v(c, 1) - v(a, 1)) - (v(b, 1) - v(a, 1)) * (v(c, 0) - v(a, 0));
        if (z <= 1e-9) continue;
      }
      keep.push(a, b, c);
    }
    out.setIndex([...keep, ...ix]);
    const mask = new Float32Array(all);
    mask.set(plain2);
    for (let i = 0; i < n_; i++) mask[N2 + i] = C[i] ? 0 : 1;
    out.userData = { join: g.userData.join, plain: mask, pens: { from: N2, all: Float32Array.from(pens) } };
    return { geometry: out, eyes: { ...eyes, l: [at2[0], Y0, at2[2]], r: [-at2[0], Y0, at2[2]], nose: [0, Y0 + tip2 * w, deep(0, tip2)], plain: true } };
  }
  var T2, FACES, HEAD, NOSES, mix, clamp, step, along, INK, WHITE, hex;
  var init_faces = __esm({
    "faces.js"() {
      T2 = __toESM(require_three());
      FACES = ["sitcom", "wacky"];
      HEAD = { sitcom: 1.3, wacky: 1.42 };
      NOSES = {
        // from between the eyes to the tip: how wide, how far out, both in half eye distances. drop: how far below the usual place the tip is
        bulb: { wide: [0.15, 0.2, 0.46], out: [0, 0.36, 0.86] },
        long: { wide: [0.15, 0.2, 0.27], out: [0, 0.62, 1.2], drop: 0.28 },
        hook: { wide: [0.16, 0.24, 0.27], out: [0, 0.86, 0.92], drop: 0.3 },
        wedge: { wide: [0.16, 0.32, 0.44], out: [0, 0.5, 1.02] },
        broad: { wide: [0.2, 0.34, 0.62], out: [0, 0.34, 0.66] },
        button: { wide: [0.1, 0.16, 0.3], out: [0, 0.14, 0.55], drop: -0.12 },
        small: { wide: [0.08, 0.13, 0.22], out: [0, 0.16, 0.5] }
      };
      mix = (a, b, t) => a + (b - a) * t;
      clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      step = (a, b, v) => {
        v = clamp((v - a) / (b - a), 0, 1);
        return v * v * (3 - 2 * v);
      };
      along = (l, t) => {
        const x = clamp(t, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, x | 0);
        return mix(l[i], l[i + 1], step(0, 1, x - i));
      };
      INK = [0.018, 0.011, 0.012];
      WHITE = [0.95, 0.95, 0.92];
      hex = (h) => new T2.Color(h[0] === "#" ? h : "#" + h).toArray();
    }
  });

  // wear.js
  function seats(p) {
    const who = p.from || p;
    if (known.has(who)) return known.get(who);
    const set = (l) => {
      for (const [b, x, q, s] of l) {
        b.position.copy(x);
        b.quaternion.copy(q);
        b.scale.copy(s);
      }
    }, now = stand(p.root);
    set(p.stand);
    p.updateWorldMatrix(true, false);
    p.updateMatrixWorld(true);
    const B = p.bones, name = new Map(Object.entries(B).map(([k, b]) => [b, k])), inv = p.root.matrixWorld.clone().invert(), of = (b) => {
      for (let x = b; x; x = x.parent) {
        const k = name.get(x);
        if (k) return /^(head|neck)/.test(k) ? "head" : /^(upperarm|lowerarm|hand)|_0\d_/.test(k) ? k.endsWith("_l") ? "left" : "right" : /spine|pelvis|clavicle|root/.test(k) ? "body" : "leg";
      }
      return "body";
    }, P = { head: [], body: [], left: [], right: [], leg: [] };
    p.root.traverse((m) => {
      if (!m.isSkinnedMesh || m.name === "ink") return;
      m.skeleton.update();
      const g = m.geometry, a = g.attributes, ix = g.index, to = inv.clone().multiply(m.matrixWorld), kind = m.skeleton.bones.map(of), N2 = a.position.count, at2 = [], who2 = [];
      for (let i = 0; i < N2; i++) {
        let w = -1, k = 0;
        for (let j2 = 0; j2 < 4; j2++) if (a.skinWeight.getComponent(i, j2) > w) {
          w = a.skinWeight.getComponent(i, j2);
          k = a.skinIndex.getComponent(i, j2);
        }
        at2.push(m.getVertexPosition(i, V()).applyMatrix4(to));
        P[who2[i] = kind[k]].push(at2[i]);
      }
      if (!ix || ix.count > 36e3) return;
      let H2 = 0;
      for (const v of at2) H2 = Math.max(H2, v.y);
      for (let t = 0; t < ix.count; t += 3) {
        const [i, j2, k] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], [x, y2, z] = [at2[i], at2[j2], at2[k]], n = Math.min(12, Math.ceil(Math.max(x.distanceTo(y2), y2.distanceTo(z), z.distanceTo(x)) / (0.025 * H2)));
        for (let r = 0; r <= n; r++) for (let s = 0; s <= n - r; s++) if (n > 1 && r < n && s < n && r + s) P[who2[i]].push(V().addScaledVector(x, 1 - (r + s) / n).addScaledVector(y2, r / n).addScaledVector(z, s / n));
      }
    });
    const all = Object.values(P).flat(), tall = all.reduce((h, v) => Math.max(h, v.y), 0), bone = {}, j = (k) => V().setFromMatrixPosition(bone[k] ??= inv.clone().multiply(B[k].matrixWorld)), first = (...l) => l.find((k) => B[k]), S = { tall, bone, at: {} };
    S.hip = j("pelvis").y;
    let H = P.head;
    if (H.length < 40) H = all.filter((v) => v.y > 0.8 * tall);
    {
      const x0 = j(first("head", "neck_01", "spine_03")).x, half = (l) => {
        let r = 0;
        for (const x of up(l.map((v) => Math.abs(v.x - x0)))) {
          if (x - r > 0.03 * tall) break;
          r = x;
        }
        return r;
      }, reach2 = share(up(H.map((v) => Math.abs(v.x - x0))), 0.9), strip = H.filter((v) => Math.abs(v.x - x0) < Math.max(0.012 * tall, 0.16 * reach2));
      let top = strip.reduce((h, v) => Math.max(h, v.y), 0);
      const R = [...Array(24).keys()].map((i2) => half(H.filter((v) => v.y <= top - i2 * 0.01 * tall && v.y > top - (i2 + 1.5) * 0.01 * tall))), most = Math.max(...R), i = R.findIndex((r) => r > 0.3 * most);
      top -= Math.max(0, i) * 0.01 * tall;
      let sink = 0.05 * tall, w = 0, d = 0, z = 0;
      for (let n = 0; n < 6; n++) {
        const band = H.filter((v) => v.y > top - sink * 1.3 && v.y <= top - sink * 0.6), r = half(band), Z = up(band.filter((v) => Math.abs(v.x - x0) < r * 0.5).map((v) => v.z));
        if (!Z.length || !r) break;
        w = 2 * r;
        z = share(Z, 0.02);
        d = clamp2(share(Z, 0.98) - z, 0.8 * w, 1.35 * w);
        sink = 0.4 * sink + 0.216 * Math.min(w, d);
      }
      w ||= 0.12 * tall;
      d ||= w;
      S.at.head = { bone: first("head", "neck_01", "spine_03"), p: [x0, top, z + d / 2], k: [w, (w + d) / 2, d] };
    }
    const chest = first("spine_03", "spine_02", "spine_01", "pelvis"), y = j(chest).y, hip = j("pelvis").y, sh = Math.abs(j(first("upperarm_l", chest)).x - j(first("upperarm_r", chest)).x), unit = Math.sqrt(Math.max(sh, 0.1 * tall) * 0.24 * tall) * 0.95, trunk = [...P.body, ...P.head, ...P.leg], slice2 = (h, t, w = 9) => (w < 1 ? all : trunk).filter((v) => Math.abs(v.y - h) < t * tall && Math.abs(v.x) < w * tall), zs = (h, w) => up(slice2(h, 0.05, w).map((v) => v.z)), side = (h, f) => {
      const cell = /* @__PURE__ */ new Map(), c = 0.08 * tall;
      for (const v of slice2(h, 0.1, 0.09)) {
        const k = `${Math.round(v.x / c)} ${Math.round(v.y / c)}`;
        cell.set(k, Math.max(cell.get(k) ?? -9, f * v.z));
      }
      const l = up([...cell.values()]);
      return f * (l[l.length >> 1] ?? 0.08 * tall);
    }, front = (h) => side(h, 1), rear = (h) => side(h, -1);
    S.unit = unit;
    S.at.back = { bone: chest, p: [0, y, rear(y)], k: unit };
    const low = hip + (y - hip) * 0.4, mid = hip + (y - hip) * 0.35;
    S.at.chest = { bone: first("spine_02", "spine_01", chest), p: [0, low, front(low)], k: unit };
    {
      const Z = zs(mid, 0.12), c = j("pelvis").z - 0.02 * tall;
      let r = 0;
      for (const x of up(slice2(mid, 0.04).filter((v) => v.z > c).map((v) => Math.abs(v.x)))) {
        if (x - r > 0.03 * tall) break;
        r = x;
      }
      const w = 2 * (r || 0.1 * tall), a = Z[0] === void 0 ? -0.08 * tall : share(Z, 0.04), b = share(Z, 0.98) ?? 0.08 * tall, d = clamp2(b - a, 0.7 * w, 1.4 * w);
      S.at.waist = { bone: "pelvis", p: [0, mid, b - d / 2], k: [w, (w + d) / 2, d] };
    }
    if (B.upperarm_r) {
      const a = j("upperarm_r"), x = a.x * 0.92, near = [...P.right, ...P.body].filter((v) => Math.abs(v.x - x) < 0.03 * tall && Math.abs(v.z - a.z) < 0.05 * tall && v.y < a.y + 0.16 * tall);
      S.at.shoulder = { bone: chest, p: [x, near.reduce((h, v) => Math.max(h, v.y), a.y), a.z], k: unit };
    }
    if (B.lowerarm_l && B.hand_l) {
      const e = j("lowerarm_l"), h = j("hand_l"), way = h.clone().sub(e), l = way.length();
      way.normalize();
      const girth = share(up(P.left.filter((v) => Math.abs(v.clone().sub(e).dot(way)) < 0.12 * l).map((v) => {
        const q = v.clone().sub(e);
        return q.addScaledVector(way, -q.dot(way)).length();
      })), 0.9) || 0.2 * l;
      S.girth = girth / l;
      S.at.arm = { bone: "lowerarm_l", p: e.toArray(), q: Q().setFromUnitVectors(V(1), way), k: l };
      S.at.hand = { bone: "hand_l", p: h.clone().addScaledVector(way, 0.35 * l).toArray(), k: unit };
    }
    S.at.feet = ["l", "r"].filter((s) => B["foot_" + s]).map((s) => {
      const a = j("foot_" + s), side2 = s === "l" ? 1 : -1, X = up(P.leg.filter((v) => v.x * side2 > 0 && v.y < 0.06 * tall).map((v) => v.x * side2));
      return { bone: "foot_" + s, p: [side2 * (share(X, 0.97) ?? Math.abs(a.x)), a.y, a.z + 0.03 * tall], k: [side2 * tall, tall, tall] };
    });
    S.at.float = { bone: chest, p: [0.62 * unit + sh / 2, y + 0.75 * unit, rear(y) - 0.3 * unit], k: unit };
    for (const a of Object.values(S.at).flat()) j(a.bone);
    set(now);
    p.updateWorldMatrix(true, true);
    known.set(who, S);
    return S;
  }
  function put2(p, name, g, make) {
    const S = seats(p), at2 = [S.at[g.on]].flat(), f = p.config.gearFit?.[g.on] || {};
    if (!at2[0]) return [];
    let k = [1, 1, 1];
    if (g.on === "arm" && g.open) k = [1, ...Array(2).fill(clamp2(S.girth * 1.12 / (g.open * (g.size || 1) * (f.size || 1)), 1, 1.7))];
    return at2.map(({ bone, p: spot, q = Q(), k: unit }) => {
      const h = new T3.Group(), turning = new T3.Group(), thing = make();
      let n = f.size || 1;
      if (g.on === "back") {
        const b = new T3.Box3().setFromObject(thing), drop = -((g.at?.[1] || 0) + b.min.y * (g.size || 1)) * unit * n, room = spot[1] - 0.04 * S.tall;
        if (drop > room) n *= room / drop;
      }
      h.matrix.copy(S.bone[bone]).invert().multiply(M().compose(V(...spot).add(V(...f.at || [0, 0, 0])), q, typeof unit === "number" ? V(unit, unit, unit) : V(...unit))).multiply(M().makeScale(n, n, n)).multiply(M().compose(V(...g.at || [0, 0, 0]), Q().setFromEuler(new T3.Euler(...(g.turn || [0, 0, 0]).map((d) => d * Math.PI / 180))), V(...k).multiplyScalar(g.size || 1)));
      h.matrixAutoUpdate = false;
      h.userData = { gear: name, on: g.on, spec: g, angle: 0, home: h.matrix.clone() };
      turning.add(thing);
      h.add(turning);
      p.bones[bone].add(h);
      return h;
    });
  }
  function stir(p, dt, t) {
    for (const h of p.worn) {
      const g = h.userData.spec, i = h.children[0];
      if (!g) continue;
      if (g.spin && (!g.rolls || /walk|run|jog|strut|sprint/i.test(p.move || ""))) {
        h.userData.angle += dt;
        i.rotation.set(...g.spin.map((v) => v * h.userData.angle));
      }
      if (g.bob) i.position.set(0, Math.sin(t * 2.2) * g.bob, Math.sin(t * 1.3) * g.bob * 0.5);
      if (g.upright) {
        h.parent.updateWorldMatrix(true, false);
        const s = V(), a = V(), w = h.parent.matrixWorld.clone().multiply(h.userData.home);
        w.decompose(a, Q(), s);
        h.matrix.copy(h.parent.matrixWorld).invert().multiply(M().compose(a, p.getWorldQuaternion(Q()), s));
        if (g.hang) h.matrix.multiply(M().makeTranslation(0, -g.hang, 0));
      }
    }
  }
  function hide(p, from, on) {
    const e = p.bones[from], gone = /* @__PURE__ */ new Set(), point = M().makeScale(0, 0, 0);
    if (!e) return;
    e.traverse((b) => b.isBone && gone.add(b));
    p.root.traverse((m) => {
      const s = m.isSkinnedMesh && m.skeleton;
      if (!s) return;
      s.whole ??= [s.bones, s.boneInverses];
      const [B, I] = s.whole;
      for (const b of s.bones) if (b.name.endsWith("_away")) b.removeFromParent();
      s.bones = on ? B.map((b) => {
        if (!gone.has(b)) return b;
        const x = new T3.Bone();
        x.name = b.name + "_away";
        e.add(x);
        return x;
      }) : B;
      s.boneInverses = on ? I.map((v, i) => gone.has(B[i]) ? point : v) : I;
    });
  }
  var T3, V, Q, M, up, share, clamp2, PLACES, known, stand;
  var init_wear = __esm({
    "wear.js"() {
      T3 = __toESM(require_three());
      V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
      Q = () => new T3.Quaternion();
      M = () => new T3.Matrix4();
      up = (a) => a.sort((x, y) => x - y);
      share = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))];
      clamp2 = (v, low, high) => Math.min(high, Math.max(low, v));
      PLACES = { head: "the top of the head, in head widths", back: "the middle of the back", chest: "the front of the belly", waist: "round the waist, in waist widths", shoulder: "the top of the right shoulder", arm: "instead of the left forearm, in forearms, pointing along x", hand: "hanging from the left hand", feet: "one beside each foot", float: "in the air behind the left shoulder" };
      known = /* @__PURE__ */ new WeakMap();
      stand = (root) => {
        const l = [];
        root.traverse((b) => {
          if (b.isBone && !b.name.endsWith("_away")) l.push([b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
        });
        return l;
      };
    }
  });

  // grasp.js
  function handle(thing, w) {
    if (w.handle) return w.handle;
    const tris = triangles(thing), [x, y] = w.grip || [0, 0.1], G = V2(x, y, 7e-4), side = slice(tris, G, V2(0, 0, 1));
    let best2 = null;
    const hit = (d) => {
      let near = 1;
      for (const [a, b] of side) {
        const e = b.clone().sub(a), c = d.x * e.y - d.y * e.x;
        if (Math.abs(c) < 1e-9) continue;
        const q = a.clone().sub(G), t = (q.x * e.y - q.y * e.x) / c, s = (q.x * d.y - q.y * d.x) / c;
        if (t > 1e-4 && s >= 0 && s <= 1) near = Math.min(near, t);
      }
      return near;
    };
    for (let l = isGun(w) ? 0 : -14; l <= (isGun(w) ? 80 : 14); l += 4) {
      const c = V2(Math.cos(l * DEG), Math.sin(l * DEG)), f = hit(c), b = hit(c.clone().negate());
      if (f + b < 0.09 && (!best2 || f + b < best2.wide - 4e-4)) best2 = { lean: l, wide: f + b, at: G.clone().addScaledVector(c, (f - b) / 2) };
    }
    best2 ??= { lean: 0, wide: 0.03, at: G.clone() };
    const axis = V2(Math.sin(best2.lean * DEG), -Math.cos(best2.lean * DEG));
    let half = 0;
    for (const s of slice(tris, best2.at, axis)) for (const p of s) if (p.distanceTo(best2.at) < 0.05) half = Math.max(half, Math.abs(p.z));
    half ||= 0.014;
    let under3 = w.fore?.[1];
    if (w.fore) {
      for (const s of slice(tris, V2(w.fore[0], 0, 0), V2(1, 0, 0))) for (const p of s) if (Math.abs(p.z) < 0.035 && p.y > w.fore[1] - 0.035 && (under3 === w.fore[1] || p.y < under3)) under3 = p.y;
    }
    return w.handle = { at: [best2.at.x, best2.at.y], lean: w.lean ?? best2.lean, wide: best2.wide, half: Math.min(half, 0.03), under: under3 };
  }
  function seat(thing, w, { F, U, back }, s, size, k, [left, up2, ahead] = [0, 0, 0]) {
    const h = handle(thing, w), X = isGun(w) || w.hold === "bow" ? F.clone().negate() : F.clone(), Z = X.clone().cross(U), P = U.clone().cross(F).multiplyScalar(s === "l" ? -1 : 1), out = (PALM * k + h.half * size - 0.03 * k) * Math.sign(P.dot(Z));
    return M2().makeRotationFromQuaternion(back).multiply(M2().makeTranslation(U.clone().cross(F).multiplyScalar(left).addScaledVector(U, up2).addScaledVector(F, ahead))).multiply(M2().makeBasis(X, U, Z)).multiply(M2().makeTranslation(0, 0, out)).multiply(M2().makeRotationZ(-tilt(w, h) * DEG)).scale(V2().setScalar(size)).multiply(M2().makeTranslation(-h.at[0], -h.at[1], 0));
  }
  function close(person, s, w, { over } = {}) {
    const u = person.root.userData, B = person.bones, H = u.at["hand_" + s], hand2 = B["hand_" + s], g = B["grip_" + s]?.userData, thing = person.held;
    if (!g || !thing || !H) return null;
    hand2.updateWorldMatrix(true, true);
    const k = u.palm || u.hip, { F, U } = g, P = U.clone().cross(F).multiplyScalar(s === "l" ? -1 : 1), split = (m) => {
      const p = V2(), q = Q2();
      m.decompose(p, q, V2());
      return { p, q };
    };
    const to = H.clone().multiply(hand2.matrixWorld.clone().invert()).multiply(thing.matrixWorld), h = handle(thing, w);
    let tris;
    if (over) {
      const at2 = V2(...h.at, 0).applyMatrix4(to), axis = V2(Math.sin(h.lean * DEG), -Math.cos(h.lean * DEG)).transformDirection(to);
      tris = bar(at2, axis, over * k);
    } else tris = triangles(thing, to);
    const out = {}, gap = {}, bends = {}, hq = split(H).q, near = (p, segs) => {
      let d = 9;
      for (const [a, b] of segs) {
        const e = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(e) / (e.lengthSq() || 1)));
        d = Math.min(d, p.distanceTo(a.clone().addScaledVector(e, t)));
      }
      return d;
    };
    for (const f of ["index", "middle", "ring", "pinky", "thumb"]) {
      const N2 = [1, 2, 3].map((i) => `${f}_0${i}_${s}`);
      if (N2.some((n) => !u.at[n] || !B[n])) continue;
      const J = N2.map((n) => split(u.at[n])), thumb = f === "thumb", limb = [J[1].p.clone().sub(J[0].p), J[2].p.clone().sub(J[1].p)];
      limb.push(limb[1].clone().multiplyScalar(0.85));
      const r = (thumb ? 85e-4 : f === "pinky" ? 65e-4 : 75e-4) * k;
      let base = Q2();
      if (thumb) base.setFromUnitVectors(limb[0].clone().normalize(), F.clone().multiplyScalar(0.5).addScaledVector(P, 0.62).addScaledVector(U, 0.5).normalize());
      const d0 = limb[0].clone().applyQuaternion(base).normalize(), axis = thumb ? P.clone().cross(F) : F.clone().cross(P);
      axis.addScaledVector(d0, -axis.dot(d0)).normalize();
      const segs = slice(tris, J[0].p, axis), R = [], most = thumb ? [0, 60, 75] : MOST, aimed = f === "index" && isGun(w) && s === "r";
      let at2 = J[0].p.clone(), sum = 0, last2 = 9;
      const ds = [];
      const link = (i, d) => limb[i].clone().applyQuaternion(base).applyQuaternion(turn(axis, d)), dist = (i, d) => {
        const l = link(i, d);
        let m = 9;
        for (const t of i ? [0.35, 0.6, 0.8, 1] : [0.6, 0.8, 1]) m = Math.min(m, near(at2.clone().addScaledVector(l, t), segs));
        return m;
      };
      for (let i = 0; i < 3; i++) {
        let d = sum;
        if (aimed) d += [14, 42, 22][i];
        else if (!(thumb && i === 0)) {
          if (!thumb && i === 0) while (d > -24 && dist(i, d) < r) d -= 4;
          while (d < sum + most[i] && dist(i, d + 4) >= r) d += 4;
        }
        last2 = Math.min(last2, dist(i, d));
        R.push(turn(axis, d).multiply(base).multiply(J[i].q));
        ds.push(d - sum);
        at2.add(link(i, d));
        sum = d;
      }
      const up2 = B[N2[0]].parent === hand2 ? hq : hq.clone().multiply(hand2.getWorldQuaternion(Q2()).invert()).multiply(B[N2[0]].parent.getWorldQuaternion(Q2()));
      R.forEach((q, i) => out[N2[i]] = (i ? R[i - 1] : up2).clone().invert().multiply(q));
      gap[f] = last2 - r;
      bends[f] = ds;
    }
    return { turns: out, gap, bends };
  }
  var T4, V2, Q2, M2, DEG, turn, PALM, isGun, triangles, slice, tilt, MOST, bar;
  var init_grasp = __esm({
    "grasp.js"() {
      T4 = __toESM(require_three());
      V2 = (x = 0, y = 0, z = 0) => new T4.Vector3(x, y, z);
      Q2 = () => new T4.Quaternion();
      M2 = () => new T4.Matrix4();
      DEG = Math.PI / 180;
      turn = (axis, d) => Q2().setFromAxisAngle(axis, d * DEG);
      PALM = 0.014;
      isGun = (w) => w.hold === "pistol" || w.hold === "long";
      triangles = (thing, to = M2()) => {
        const out = [];
        thing.updateMatrixWorld(true);
        const back = thing.matrixWorld.clone().invert();
        thing.traverse((o) => {
          if (!o.isMesh || o.name === "ink") return;
          const p = o.geometry.attributes.position, ix = o.geometry.index, m = to.clone().multiply(back).multiply(o.matrixWorld), v = [];
          for (let i = 0; i < p.count; i++) v.push(V2().fromBufferAttribute(p, i).applyMatrix4(m));
          for (let i = 0; i < (ix || p).count; i += 3) out.push(ix ? [v[ix.getX(i)], v[ix.getX(i + 1)], v[ix.getX(i + 2)]] : [v[i], v[i + 1], v[i + 2]]);
        });
        return out;
      };
      slice = (tris, at2, n) => {
        const out = [], d0 = at2.dot(n);
        for (const t of tris) {
          const d = t.map((p) => p.dot(n) - d0);
          if (d[0] > 0 === d[1] > 0 && d[1] > 0 === d[2] > 0) continue;
          const e = [];
          for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) if (d[a] > 0 !== d[b] > 0) e.push(t[a].clone().lerp(t[b], d[a] / (d[a] - d[b])));
          out.push(e);
        }
        return out;
      };
      tilt = (w, h) => isGun(w) ? Math.max(0, Math.min(40, h.lean - 16)) : 0;
      MOST = [88, 100, 62];
      bar = (at2, axis, r) => {
        const x = V2(0, 0, 1).cross(axis).normalize(), z = axis.clone().cross(x), ring = [-0.12, 0.12].map((l) => Array.from({ length: 14 }, (_, i) => at2.clone().addScaledVector(axis, l).addScaledVector(x, Math.cos(i / 7 * Math.PI) * r).addScaledVector(z, Math.sin(i / 7 * Math.PI) * r)));
        return ring[0].flatMap((p, i) => {
          const j = (i + 1) % 14;
          return [[p, ring[1][i], ring[0][j]], [ring[0][j], ring[1][i], ring[1][j]]];
        });
      };
    }
  });

  // hands.js
  function reach(a, b, c, to, pole) {
    const A = at(a), l1 = at(b).distanceTo(A), l2 = at(c).distanceTo(at(b)), d = to.clone().sub(A), n = Math.min(d.length(), (l1 + l2) * 0.998);
    d.normalize();
    const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    aim(a, b, d.clone().multiplyScalar(x).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - x * x))));
    aim(b, c, A.addScaledVector(d, n).sub(at(b)));
  }
  function hold(B, s, to, F, U, pole) {
    const [a, b, c, g] = ["upperarm_", "lowerarm_", "hand_", "grip_"].map((k) => B[k + s]), { F: f, U: u, back } = g.userData, turn2 = () => {
      const q = rot(g).multiply(back);
      face(c, frame(F, U).multiply(frame(f.clone().applyQuaternion(q), u.clone().applyQuaternion(q)).invert()).multiply(rot(c)));
    };
    for (let i = 0; i < 2; i++) {
      turn2();
      reach(a, b, c, to.clone().sub(at(g).sub(at(c))), pole);
    }
    turn2();
  }
  function butt(gun, w) {
    if (w.butt) return V3(...w.butt, 0);
    const P = [], v = V3(), in_ = gun.matrixWorld.clone().invert();
    gun.traverse((o) => {
      const a = o.isMesh && o.geometry.attributes.position;
      if (!a) return;
      const m = in_.clone().multiply(o.matrixWorld);
      for (let i = 0; i < a.count; i++) P.push(v.fromBufferAttribute(a, i).applyMatrix4(m).clone());
    });
    const x = P.reduce((s, p) => Math.max(s, p.x), -9), y = P.filter((p) => p.x > x - 0.03).map((p) => p.y);
    w.butt = [x, (Math.min(...y) + Math.max(...y)) / 2];
    return V3(...w.butt, 0);
  }
  function walk(person, clip, names, step3, every = 1) {
    let nth = 0;
    const B = person.bones, byName = {};
    person.root.traverse((o) => {
      byName[o.name] ??= o;
    });
    for (const b of Object.values(B)) byName[b.name] = b;
    const was2 = new Map([.../* @__PURE__ */ new Set([...Object.values(B), ...clip.tracks.map((t) => byName[t.name.split(".")[0]]).filter(Boolean)])].map((b) => [b, [b.position.clone(), b.quaternion.clone()]])), arms = names.map((k) => B[k] || byName[k]), n = Math.max(1, Math.ceil(clip.duration * 30)), times = Array.from({ length: n + 1 }, (_, i) => i / n * clip.duration), out = arms.map(() => []), read2 = clip.tracks.map((t) => {
      const [k, p] = t.name.split(".");
      return [byName[k]?.[p], t.createInterpolant(new Float32Array(t.getValueSize()))];
    }).filter((r) => r[0]);
    let turns = {};
    for (const t of times) {
      if (nth++ % every) continue;
      for (const [o, i] of read2) o.fromArray(i.evaluate(t));
      person.root.updateMatrixWorld(true);
      turns = step3(t, arms) || turns;
      arms.forEach((b, i) => {
        const a = out[i], q = b.quaternion, p = a.length - 4;
        if (p >= 0 && a[p] * q.x + a[p + 1] * q.y + a[p + 2] * q.z + a[p + 3] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        a.push(q.x, q.y, q.z, q.w);
      });
    }
    for (const [b, [p, q]] of was2) {
      b.position.copy(p);
      b.quaternion.copy(q);
    }
    person.root.updateMatrixWorld(true);
    const new_ = [...arms.map((b, i) => new T5.QuaternionKeyframeTrack(b.name + ".quaternion", times, out[i])), ...Object.entries(turns).map(([k, q]) => new T5.QuaternionKeyframeTrack(k + ".quaternion", [0], q.toArray()))], mine = new Set(new_.map((t) => t.name));
    return new T5.AnimationClip(clip.name, clip.duration, [...clip.tracks.filter((t) => !mine.has(t.name)), ...new_]);
  }
  function land(person, clip) {
    const B = person.bones, track = clip.tracks.find((t) => t.name === B.pelvis?.name + ".position"), tall = person.root.userData.pose?.pelvis.p.y;
    if (!track || !tall) return clip;
    person.root.updateWorldMatrix(true, true);
    const home = person.root.matrixWorld.clone().invert(), at_ = home.clone().multiply(B.pelvis.parent.matrixWorld), v = V3(), hips = (i) => v.fromArray(track.values, i * 3).applyMatrix4(at_).y / tall, ease3 = (h) => {
      const t = Math.max(0, Math.min(1, (0.75 - h) / 0.2));
      return t * t * (3 - 2 * t);
    }, keys = track.times.length;
    let low = 9;
    for (let i = 0; i < keys; i++) low = Math.min(low, hips(i));
    if (low > 0.7) return clip;
    const skin = [], some = [];
    person.root.traverse((o) => {
      if (o.isSkinnedMesh) skin.push(o);
    });
    const every = Math.max(1, Math.round(skin.reduce((n2, m) => n2 + m.geometry.attributes.position.count, 0) / 300));
    for (const m of skin) for (let i = 0; i < m.geometry.attributes.position.count; i += every) if (!/skirt|cape|^Bone_/i.test(m.skeleton.bones[m.geometry.attributes.skinIndex.getX(i)]?.name)) some.push([m, i]);
    const T_ = [], up2 = [];
    let n = 0;
    walk(person, clip, [], (t) => {
      if (n++ % 3) return;
      T_.push(t);
      const h = v.setFromMatrixPosition(B.pelvis.matrixWorld).applyMatrix4(home).y / tall;
      if (h > 0.75) {
        up2.push(0);
        return;
      }
      const y = some.map(([m, i]) => m.localToWorld(m.getVertexPosition(i, v)).applyMatrix4(home).y).sort((a, b) => a - b);
      up2.push(Math.max(0, -y[y.length * 0.03 | 0]) * ease3(h));
    });
    const wide2 = up2.map((_, i) => Math.max(...up2.slice(Math.max(0, i - 1), i + 2))), soft = wide2.map((_, i) => {
      const l = wide2.slice(Math.max(0, i - 1), i + 2);
      return l.reduce((a, b) => a + b) / l.length;
    }), lift = (t) => {
      let i = T_.findIndex((x) => x >= t);
      if (i < 0) return soft.at(-1);
      if (!i) return soft[0];
      return soft[i - 1] + (soft[i] - soft[i - 1]) * (t - T_[i - 1]) / (T_[i] - T_[i - 1]);
    };
    const out = track.clone(), dir = V3(0, 1, 0).applyMatrix4(at_.clone().invert()).sub(V3().applyMatrix4(at_.clone().invert()));
    for (let i = 0; i < keys; i++) {
      const l = lift(track.times[i]);
      out.values[i * 3] += dir.x * l;
      out.values[i * 3 + 1] += dir.y * l;
      out.values[i * 3 + 2] += dir.z * l;
    }
    return new T5.AnimationClip(clip.name, clip.duration, clip.tracks.map((t) => t === track ? out : t));
  }
  function sprawl(person, clip) {
    const B = person.bones, P = person.root.userData.pose, tall = P?.pelvis?.p.y;
    if (!person.root.userData.hocks || !tall || !B.calf_l || !B.ball_l || !B.spine_03) return clip;
    const home = M3(), y = (o) => at(o).applyMatrix4(home).y, step3 = (v, a, b) => {
      const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    }, track = clip.tracks.find((t) => t.name === B.pelvis.name + ".position");
    if (!track) return clip;
    person.root.updateWorldMatrix(true, true);
    home.copy(person.root.matrixWorld).invert();
    let any = false;
    const flat2 = () => step3(y(B.pelvis) / tall, 0.55, 0.35) * step3(Math.abs(y(B.spine_03) - y(B.pelvis)) / tall, 0.4, 0.22), lay = (b, next, high, k) => {
      const from = at(b).applyMatrix4(home), to = at(next).applyMatrix4(home), long = to.distanceTo(from), rise = Math.max(-0.95, Math.min(0.95, (high - from.y) / long)), way = to.sub(from).setY(0).normalize().multiplyScalar(Math.sqrt(1 - rise * rise)).setY(rise);
      aim(b, next, at(next).sub(at(b)).normalize().lerp(way.transformDirection(person.root.matrixWorld), k));
    };
    const out = walk(person, clip, ["thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"], () => {
      const k = flat2();
      if (!k) return;
      any = true;
      for (const s of "lr") {
        lay(B["thigh_" + s], B["calf_" + s], 0.11 * tall, k);
        lay(B["calf_" + s], B["foot_" + s], 0.075 * tall, k);
        lay(B["foot_" + s], B["ball_" + s], 0.03 * tall, k);
      }
    });
    return any ? out : clip;
  }
  function tail(person, clip) {
    const hips = person.bones.pelvis, ours = new Set(Object.values(person.bones)), { root } = person, home = M3(), v = V3(), found = [];
    if (!hips || root.userData.cartoon) return clip;
    root.updateWorldMatrix(true, true);
    home.copy(root.matrixWorld).invert();
    for (const b of hips.children) {
      if (!b.isBone || ours.has(b) || /skirt|cape/i.test(b.name)) continue;
      const in_ = /* @__PURE__ */ new Set();
      b.traverse((o) => in_.add(o));
      const all = [];
      let back = 0;
      root.traverse((m) => {
        if (!m.isSkinnedMesh) return;
        const { position: p, skinIndex: J, skinWeight: W } = m.geometry.attributes, list = m.skeleton.bones.map((o) => in_.has(o)), o0 = V3().setFromMatrixPosition(M3().copy(m.skeleton.boneInverses[m.skeleton.bones.indexOf(b)] || M3()).invert()), z0 = o0.z;
        for (let i = 0; i < p.count; i++) {
          let w = 0;
          for (let j = 0; j < 4; j++) if (list[J.getComponent(i, j)]) w += W.getComponent(i, j);
          if (w > 0.6) {
            all.push([m, i, Math.hypot(...v.fromBufferAttribute(p, i).sub(o0))]);
            back = Math.max(back, z0 - p.getZ(i));
          }
        }
      });
      const long = Math.max(...all.map((q) => q[2])), pts = all.filter((q) => q[2] > 0.45 * long);
      if (pts.length > 3 && back > 0.12 * root.userData.pose.pelvis.p.y) found.push([b, pts.filter((_, i) => i % Math.ceil(pts.length / 90) === 0)]);
    }
    for (const [b, pts] of found) {
      const now = b.quaternion.clone(), still = root.userData.still?.get(b) || now, moves2 = clip.tracks.some((q) => q.name === b.name + ".quaternion");
      b.quaternion.copy(still);
      const T_ = [], need = [], side = V3(), low = V3();
      let n = 0;
      walk(person, clip, [], (t) => {
        if (n++ % 2) return;
        T_.push(t);
        const at_ = v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(home).clone(), P = pts.map(([m, i]) => m.localToWorld(m.getVertexPosition(i, V3())).applyMatrix4(home).sub(at_)), floor = 0.012 - at_.y;
        if (P.every((p) => p.y > floor)) {
          need.push(0);
          return;
        }
        side.set(0, 0, 0);
        for (const p of P) side.add(low.copy(p).setY(0));
        side.normalize();
        let a = 0;
        const R = P.map((p) => [p.dot(side), p.y]);
        while (a < 100 && R.some(([r, y]) => r > 0 && r * Math.sin(a * Math.PI / 180) + y * Math.cos(a * Math.PI / 180) < floor)) a += 3;
        need.push(a);
      });
      if (!need.some(Boolean)) {
        b.quaternion.copy(now);
        continue;
      }
      const wide2 = need.map((_, i) => Math.max(...need.slice(Math.max(0, i - 2), i + 3))), soft = wide2.map((_, i) => {
        const l = wide2.slice(Math.max(0, i - 2), i + 3);
        return l.reduce((a, c) => a + c) / l.length;
      }), much = (t) => {
        let i = T_.findIndex((x) => x >= t);
        return i < 0 ? soft.at(-1) : !i ? soft[0] : soft[i - 1] + (soft[i] - soft[i - 1]) * (t - T_[i - 1]) / (T_[i] - T_[i - 1]);
      };
      clip = walk(person, clip, [b.name], (t) => {
        if (!moves2) {
          b.quaternion.copy(still);
          b.updateMatrixWorld(true);
        }
        const a = much(t) * Math.PI / 180;
        if (!a) return;
        const at_ = at(b), dir = V3();
        for (const [m, i] of pts) dir.add(m.localToWorld(m.getVertexPosition(i, V3())).sub(at_));
        const up2 = V3(0, 1, 0).transformDirection(root.matrixWorld);
        dir.addScaledVector(up2, -dir.dot(up2)).normalize();
        face(b, Q3().setFromAxisAngle(dir.cross(up2).normalize(), a).multiply(rot(b)));
      });
      b.quaternion.copy(now);
    }
    return clip;
  }
  function clear(person, clip, w, loop) {
    const B = person.bones, { root, held } = person, [E, H, g] = [B.lowerarm_r, B.hand_r, B.grip_r];
    if (!held || !E || !H || !g || !B.upperarm_r) return clip;
    root.updateWorldMatrix(true, true);
    const home = root.matrixWorld.clone().invert(), v = V3(), u = V3();
    if (!w.reach) {
      const back = held.matrixWorld.clone().invert(), P = [];
      held.traverse((m) => {
        const a = m.isMesh && m.name !== "ink" && m.geometry.attributes.position;
        if (!a) return;
        const to = back.clone().multiply(m.matrixWorld);
        for (let i = 0; i < a.count; i++) {
          const p = V3().fromBufferAttribute(a, i).applyMatrix4(to);
          if (Math.hypot(p.x - w.grip?.[0], p.y - w.grip?.[1]) > 0.12) P.push(p);
        }
      });
      w.reach = P.filter((_, i) => i % Math.ceil(P.length / 14) === 0);
    }
    if (!person.flesh) {
      const not = /* @__PURE__ */ new Set(), all = [];
      E.traverse((o) => not.add(o));
      root.traverse((m) => {
        if (!m.isSkinnedMesh || !m.visible) return;
        const { position: p, normal: n, skinIndex: J, skinWeight: W } = m.geometry.attributes;
        if (n) for (let i = 0; i < p.count; i++) {
          let b = 0, most = 0;
          for (let j = 0; j < 4; j++) {
            const k = W.getComponent(i, j);
            if (k > most) {
              most = k;
              b = J.getComponent(i, j);
            }
          }
          if (!not.has(m.skeleton.bones[b])) all.push([m, i, b]);
        }
      });
      const loose = all.filter(([m, , b]) => /^skirt_/.test(m.skeleton.bones[b].name)), thin = (l, n) => l.filter((_, i) => i % Math.ceil(l.length / n) === 0);
      person.flesh = [...thin(all.filter(([m, , b]) => m.skeleton.bones[b] !== B.upperarm_r), 260), ...thin(loose, 120).map((f) => [...f, 1]), ...thin(all.filter(([m, , b]) => m.skeleton.bones[b] === B.upperarm_r), 40).map((f) => [...f, 2])];
    }
    const shots = [], every = Math.max(1, Math.ceil(clip.duration * 30) / (loop ? 9 : 14) | 0);
    walk(person, clip, [], (t) => {
      const wrist = at(H), way = rot(g).multiply(g.userData.back), F = g.userData.F.clone().applyQuaternion(way), U = g.userData.U.clone().applyQuaternion(way), to = held.matrixWorld, turns = /* @__PURE__ */ new Map(), low = at(B.pelvis).sub(wrist), spine = at(B.head || B.neck_01).sub(wrist).sub(low).normalize();
      shots.push({ t, out: V3(0, 0, -1).transformDirection(root.matrixWorld), arm: at(B.upperarm_r).sub(wrist), y: home.elements[13] + wrist.y * home.elements[5], up: home.elements[5], fore: wrist.clone().sub(at(E)).normalize(), U, P: F.clone().cross(U), wrist, pts: w.reach.map((p) => p.clone().applyMatrix4(to).sub(wrist)), skin: flat(person.flesh.map(([m, i, b, loose]) => {
        let N2 = turns.get(m) || turns.set(m, /* @__PURE__ */ new Map()).get(m), r = N2.get(b);
        if (!r) N2.set(b, r = M3().multiplyMatrices(m.skeleton.bones[b].matrixWorld, m.skeleton.boneInverses[b]).multiply(m.bindMatrix));
        const p = m.getVertexPosition(i, V3()).applyMatrix4(m.matrixWorld).sub(wrist), N_ = V3().fromBufferAttribute(m.geometry.attributes.normal, i).transformDirection(r), from = p.clone().sub(low);
        from.addScaledVector(spine, -from.dot(spine)).normalize();
        return [p, loose !== 2 && (loose || N_.dot(from) < 0) ? from : N_, loose];
      })) });
    }, every);
    const turned = (s, [twist, bend, tip2, away = 0]) => turn_(s.out, away).multiply(turn_(s.fore, twist)).multiply(turn_(s.P, tip2)).multiply(turn_(s.U, bend)), cost = (c, list = shots, limit = Infinity) => {
      let sum = 0;
      const o = V3(), most = limit * list.length * w.reach.length;
      for (const s of list) {
        if (sum > most) return Infinity;
        const q = turned(s, c), still = c[3] && turn_(s.out, -c[3]);
        if (c[3]) o.copy(s.arm).sub(v.copy(s.arm).applyQuaternion(turn_(s.out, c[3])));
        for (const p of s.pts) {
          v.copy(p).applyQuaternion(q).add(o);
          const y = s.y + v.y * s.up;
          if (y < 0.01) sum += Math.min(0.3, 0.01 - y) * 2;
          if (still) u.copy(v).sub(o).applyQuaternion(still);
          else u.copy(v);
          if (sum > most) return Infinity;
          const [skin, cloth, arm] = s.skin;
          sum += Math.min(0.15, -Math.min(0, under(u, arm, under(v, skin, FAR2)).deep, under(v, cloth, FAR2).deep));
        }
      }
      return sum / list.length / w.reach.length;
    };
    const gun = w.hold === "pistol" || w.hold === "long", ok = 2e-4, seek = (from, list) => {
      let best2 = from, low = cost(from, list);
      for (const away of [0, 12, 24, 36]) {
        for (const twist of gun ? [-30, 0, 30] : SPAN(-90, 90, 15)) for (const bend of gun ? SPAN(-45, 45, 15) : [0]) for (const tip2 of SPAN(-45, 45, 15)) {
          const c = [twist, bend, tip2, away], turn2 = 5e-5 * (Math.abs(twist - from[0]) / 2 + Math.abs(bend - from[1]) + Math.abs(tip2 - from[2]) + away), much = turn2 < low ? cost(c, list, low - turn2) + turn2 : Infinity;
          if (much < low) {
            low = much;
            best2 = c;
          }
        }
        if (cost(best2, list) < 3 * ok) break;
      }
      return best2;
    };
    if (cost([0, 0, 0, 0]) < ok) return clip;
    const usual = seek([0, 0, 0, 0], shots), bad = shots.filter((s) => cost(usual, [s]) > 5 * ok), more = bad.length && bad.length < shots.length ? seek(usual, bad) : usual, D = clip.duration;
    if (![...usual, ...more].some(Boolean)) return clip;
    const near = (t) => Math.min(...bad.map((s) => {
      const d = Math.abs(t - s.t);
      return loop ? Math.min(d, D - d) : d;
    })), gap = every / 30;
    return walk(person, clip, ["upperarm_r", "lowerarm_r", "hand_r"], (t) => {
      let k = more === usual ? 0 : Math.max(0, Math.min(1, 1 - (near(t) - gap * 0.6) / Math.max(0.12, gap)));
      k *= k * (3 - 2 * k);
      const c = usual.map((a, i) => a + (more[i] - a) * k), wrist = at(H), way = rot(g).multiply(g.userData.back), F = g.userData.F.clone().applyQuaternion(way), U = g.userData.U.clone().applyQuaternion(way), out = V3(0, 0, -1).transformDirection(root.matrixWorld), s = { out, fore: wrist.sub(at(E)).normalize(), U, P: F.cross(U) }, q = turned(s, c).multiply(rot(H)), e = turn_(out, c[3]).multiply(turn_(s.fore, c[0] / 2)).multiply(rot(E));
      if (c[3]) face(B.upperarm_r, turn_(out, c[3]).multiply(rot(B.upperarm_r)));
      face(E, e);
      face(H, q);
    });
  }
  function steady(person, clip) {
    const B = person.bones, U = person.root.userData, home = (n) => Q3().setFromRotationMatrix(M3().extractRotation(U.at[n])), [head, chest] = ["head", "spine_03"].map((n) => home(n).invert()), way = person.root.getWorldQuaternion(Q3()), back = way.clone().invert();
    return walk(person, clip, ["head"], () => {
      const turn2 = (n, was2) => back.clone().multiply(rot(B[n])).multiply(was2), up2 = V3(0, 1, 0).applyQuaternion(turn2("spine_03", chest)).y, k = Math.max(0, Math.min(1, (up2 - 0.3) / 0.45)), D = turn2("head", head), l = Math.hypot(D.y, D.w) || 1, yaw = Q3().set(0, D.y / l, 0, D.w / l), lean = D.clone().multiply(yaw.clone().invert());
      if (lean.w < 0) lean.set(-lean.x, -lean.y, -lean.z, -lean.w);
      face(B.head, way.clone().multiply(Q3().slerp(lean, 1 - 0.7 * k)).multiply(yaw).multiply(home("head")));
    });
  }
  function brace(person, clip, w, { stock, level, cheek } = {}) {
    const B = person.bones, gun = person.held;
    if (!gun || !B.grip_l || !B.upperarm_l || !B.lowerarm_l) return clip;
    const long = w.hold === "long", shift = person.weaponFit.at, ours = long && shift.some(Boolean) && shift;
    const h = handle(gun, w), [gx, gy] = h.at, [fx, fy] = w.fore ? [w.fore[0], h.under] : [gx - 0.3, gy + 0.06], palm = B.grip_l.userData.k, U = person.root.userData, chest = Q3().setFromRotationMatrix(M3().extractRotation(U.at.spine_03)).invert();
    person.root.updateMatrixWorld(true);
    const end = long && stock && butt(gun, w);
    let C = null, fist = null;
    const arm_ = at(B.upperarm_l).distanceTo(at(B.lowerarm_l)) + at(B.lowerarm_l).distanceTo(at(B.hand_l)), broad = B.upperarm_r ? Math.max(0, at(B.upperarm_l).distanceTo(at(B.upperarm_r)) / 2 - 0.55 * arm_) : 0;
    if (long && B.upperarm_r && 2 * arm_ < at(B.upperarm_l).distanceTo(at(B.upperarm_r))) return walk(person, clip, ARMS, () => {
      const D = rot(B.spine_03).multiply(chest), body = (x, y, z) => V3(x, y, z).applyQuaternion(D), k = V3().setFromMatrixScale(person.root.matrixWorld).x, to = at(B.upperarm_r).add(body(-0.35 * arm_, -0.45 * arm_, 0.6 * arm_)).add(body(...shift).multiplyScalar(k));
      aim(B.upperarm_l, B.lowerarm_l, body(0.45, -1, 0.1));
      aim(B.lowerarm_l, B.hand_l, body(0.15, -1, 0.4));
      const ahead = V3(0, 0, 1).transformDirection(person.root.matrixWorld);
      hold(B, "r", to, ahead, body(0, 1, 0), body(-0.8, -0.6, -0.6));
      face(B.hand_r, Q3().setFromUnitVectors(V3(-1, 0, 0).transformDirection(gun.matrixWorld), ahead).multiply(rot(B.hand_r)));
    });
    return walk(person, clip, [...ARMS, ...cheek ? ["neck_01", "head"] : []], () => {
      const m = () => gun.matrixWorld, dir = (x, y, z) => V3(x, y, z).transformDirection(m()), k = V3().setFromMatrixScale(m()).x, D = rot(B.spine_03).multiply(chest), body = (x, y, z) => V3(x, y, z).applyQuaternion(D);
      C ??= level ? Q3().setFromUnitVectors(dir(-1, 0, 0), V3(0, 0, 1).transformDirection(person.root.matrixWorld)) : Q3();
      if (cheek) {
        face(B.neck_01, Q3().setFromAxisAngle(body(0, 0, 1), cheek * 0.5 * Math.PI / 180).multiply(rot(B.neck_01)));
        face(B.head, Q3().setFromAxisAngle(body(0, 0, 1), cheek * 0.5 * Math.PI / 180).multiply(Q3().setFromAxisAngle(body(1, 0, 0), cheek * 0.6 * Math.PI / 180)).multiply(rot(B.head)));
      }
      if (end || level || ours) {
        const from = end ? end.clone().applyMatrix4(m()) : at(B.hand_r), to = end ? at(B.upperarm_r).add(body(stock[0] / 100, stock[1] / 100 + (level ? Math.min(0, 0.05 - (fy + 0.04 - end.y)) : 0), stock[2] / 100).multiplyScalar(k)).add(body(broad, 0, 0)) : from.clone(), turned = level ? C : !end ? Q3() : Q3().setFromAxisAngle(dir(0, 0, 1), tilt(w, h) * Math.PI / 180), q = turned.clone().multiply(rot(B.hand_r));
        if (ours) to.add(body(...ours));
        reach(B.upperarm_r, B.lowerarm_r, B.hand_r, at(B.hand_r).sub(from).applyQuaternion(turned).add(to), body(-0.55, -1, -0.25));
        face(B.hand_r, q);
      }
      if (long) {
        const f = dir(-1, 0, 0), u = dir(0, 1, 0), r = f.clone().cross(u), A = at(B.upperarm_l);
        let x = fx;
        const spot = () => V3(x, fy, 0).applyMatrix4(m()).addScaledVector(u, (0.03 - PALM) * palm), arm = at(B.lowerarm_l).distanceTo(A) + at(B.hand_l).distanceTo(at(B.lowerarm_l));
        while (x < gx - 0.12 && spot().distanceTo(A) > arm * 1.06) x += 0.01;
        const to = spot(), from = to.clone().sub(A).normalize(), F = r.clone().multiplyScalar(0.75).addScaledVector(from, 0.75).addScaledVector(u, 0.2);
        F.addScaledVector(u, 0.15 - F.normalize().dot(u)).normalize();
        hold(B, "l", to, F, f, u.clone().multiplyScalar(-1).addScaledVector(r, -0.45));
      } else {
        const f = dir(-1, 0, 0), u = dir(0, 1, 0), r = f.clone().cross(u), to = V3(gx, gy, 0).applyMatrix4(m()).addScaledVector(f, 0.022 * k).addScaledVector(r, -0.012 * k).addScaledVector(u, -0.016 * k);
        hold(B, "l", to, f.clone().addScaledVector(r, 0.55).addScaledVector(u, -0.2).normalize(), u, u.clone().multiplyScalar(-1).addScaledVector(r, -0.5));
      }
      return fist ??= close(person, "l", w, long ? {} : { over: 0.034 })?.turns;
    });
  }
  function draw(person, clip, w, { draw: [nock, full, loose] }) {
    const B = person.bones, bow = person.held, U = person.root.userData;
    if (!bow || ARMS.some((k2) => !B[k2]) || !B.grip_l || !B.grip_r) return clip;
    let skin;
    person.root.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton.bones.includes(B.head)) skin ??= o;
    });
    const k = B.grip_l.userData.k, [gx, gy] = handle(bow, w).at, X = w.string ? (w.string[0][0] + w.string[1][0]) / 2 : gx + 0.15, nose2 = U.eyes?.nose && skin && V3(...U.eyes.nose).applyMatrix4(skin.bindMatrix).applyMatrix4(skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(B.head)]);
    return walk(person, clip, ARMS, (t, arms) => {
      const from = arms.map((b) => b.quaternion.clone()), dir = (x, y, z2) => V3(x, y, z2).transformDirection(person.root.matrixWorld), z = V3().setFromMatrixScale(person.root.matrixWorld).x * k, ahead = dir(0, 0, 1), left = dir(1, 0, 0), up2 = dir(0, 1, 0);
      const mouth = (nose2 ? nose2.clone().applyMatrix4(B.head.matrixWorld) : at(B.head).addScaledVector(ahead, 0.1 * z).addScaledVector(up2, 0.05 * z)).addScaledVector(up2, -0.034 * z).addScaledVector(left, -0.034 * z).addScaledVector(ahead, -0.018 * z);
      const L = at(B.upperarm_l), base = mouth.clone().addScaledVector(up2, -REST), arm = (at(B.lowerarm_l).distanceTo(L) + at(B.hand_l).distanceTo(at(B.lowerarm_l))) * 0.985 + 0.08 * z, d = base.clone().sub(L), f = d.dot(ahead), out = -f + Math.sqrt(Math.max(0.01, f * f - d.lengthSq() + arm * arm));
      hold(B, "l", base.addScaledVector(ahead, out), ahead, up2.clone().addScaledVector(left, -0.2).normalize(), left.clone().multiplyScalar(0.8).sub(up2));
      const string2 = V3(X, gy + REST, 0).applyMatrix4(bow.matrixWorld).lerp(mouth, ease(t, nock, full)), gone = ease(t, loose, loose + 0.12);
      hold(B, "r", string2.addScaledVector(ahead, -0.018 * z - 0.1 * z * gone).addScaledVector(left, -0.05 * z * gone), ahead, up2, up2.clone().multiplyScalar(0.3).sub(left).addScaledVector(ahead, -0.7));
      const on = ease(t, 0, nock);
      arms.forEach((b, i) => b.quaternion.copy(from[i].slerp(b.quaternion, on)));
    });
  }
  function bowParts() {
    return { string: tube(2e-3), shaft: tube(4e-3), tip: tube(9e-3, 0, 5e-4), feather: new T5.PlaneGeometry(0.022, 0.09).translate(0.013, 0.075, 0), ...Object.fromEntries([["pale", 14209728], ["wood", 11897429], ["steel", 7633021], ["white", 15262938]].map(([k, color]) => [k, new T5.MeshStandardMaterial({ color, roughness: 0.8, side: k === "white" ? T5.DoubleSide : T5.FrontSide })])) };
  }
  function string(bow, w, M7 = bowParts()) {
    const part = (g, c) => {
      const m = new T5.Mesh(g, c);
      m.castShadow = true;
      return m;
    }, u = bow.userData.bow = { a: part(M7.string, M7.pale), b: part(M7.string, M7.pale), arrow: new T5.Group(), ends: w.string.map((p) => V3(...p, 0)) }, shaft = part(M7.shaft, M7.wood), tip2 = part(M7.tip, M7.steel);
    shaft.scale.y = 0.74;
    tip2.scale.y = 0.045;
    tip2.position.y = 0.74;
    u.arrow.add(shaft, tip2);
    for (let i = 0; i < 3; i++) {
      const v = part(M7.feather, M7.white);
      v.rotation.y = i * 2 * Math.PI / 3;
      u.arrow.add(v);
    }
    bow.add(u.a, u.b, u.arrow);
  }
  function strung(person, w, { draw: [nock, , loose] = [9, 9, 9] } = {}) {
    const bow = person.held, { a, b, arrow, ends } = bow.userData.bow, t = person.actionTime, on = t >= nock && t < loose, [gx, gy] = handle(bow, w).at;
    let mid = ends[0].clone().lerp(ends[1], (gy + REST - ends[0].y) / (ends[1].y - ends[0].y));
    if (on) {
      person.root.updateMatrixWorld(true);
      mid = bow.worldToLocal(person.rider ? at(person.bones.hand_r) : fingers(person.bones.grip_r));
    }
    span(a, ends[0], mid);
    span(b, ends[1], mid);
    arrow.visible = on;
    if (on) span(arrow, mid, V3(gx, gy + REST, 0));
  }
  var T5, V3, Q3, M3, at, rot, face, aim, frame, SPAN, FAR2, flat, under, turn_, ARMS, ease, REST, fingers, tube, UP, span;
  var init_hands = __esm({
    "hands.js"() {
      T5 = __toESM(require_three());
      init_grasp();
      V3 = (x = 0, y = 0, z = 0) => new T5.Vector3(x, y, z);
      Q3 = () => new T5.Quaternion();
      M3 = () => new T5.Matrix4();
      at = (o) => V3().setFromMatrixPosition(o.matrixWorld);
      rot = (o) => o.getWorldQuaternion(Q3());
      face = (b, q) => {
        b.quaternion.copy(rot(b.parent).invert().multiply(q));
        b.updateMatrixWorld(true);
      };
      aim = (b, next, to) => face(b, Q3().setFromUnitVectors(at(next).sub(at(b)).normalize(), to.clone().normalize()).multiply(rot(b)));
      frame = (F, U) => {
        const u = U.clone().addScaledVector(F, -U.dot(F)).normalize();
        return Q3().setFromRotationMatrix(M3().makeBasis(F, u, F.clone().cross(u)));
      };
      SPAN = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);
      FAR2 = { near: 0.12, deep: 0 };
      flat = (skin) => [void 0, 1, 2].map((part) => {
        const l = skin.filter((k) => k[2] === part), blocks = [];
        for (let i = 0; i < l.length; i += 16) {
          const some = l.slice(i, i + 16), all = new Float64Array(some.length * 6), box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
          some.forEach(([p, n], j) => {
            all.set([p.x, p.y, p.z, n.x, n.y, n.z], j * 6);
            for (let a = 0; a < 3; a++) {
              box[a] = Math.min(box[a], all[j * 6 + a]);
              box[a + 3] = Math.max(box[a + 3], all[j * 6 + a]);
            }
          });
          blocks.push({ all, box });
        }
        return blocks;
      });
      under = ({ x, y, z }, blocks, found) => {
        let near = found.near, from = null, at2 = 0;
        for (const { all, box } of blocks) {
          const X = Math.max(box[0] - x, 0, x - box[3]), Y = Math.max(box[1] - y, 0, y - box[4]), Z = Math.max(box[2] - z, 0, z - box[5]);
          if (!(X * X + Y * Y + Z * Z < near)) continue;
          for (let i = 0; i < all.length; i += 6) {
            const a = all[i] - x, b = all[i + 1] - y, c = all[i + 2] - z, d = a * a + b * b + c * c;
            if (d < near) {
              near = d;
              from = all;
              at2 = i;
            }
          }
        }
        return from ? { near, deep: (x - from[at2]) * from[at2 + 3] + (y - from[at2 + 1]) * from[at2 + 4] + (z - from[at2 + 2]) * from[at2 + 5] - 0.012 } : found;
      };
      turn_ = (axis, d) => Q3().setFromAxisAngle(axis, d * Math.PI / 180);
      ARMS = ["upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r"];
      ease = (t, a, b) => {
        t = Math.max(0, Math.min(1, (t - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      REST = 0.045;
      fingers = (g) => at(g).add(g.userData.F.clone().multiplyScalar(0.018 * g.userData.k).applyQuaternion(rot(g).multiply(g.userData.back)));
      tube = (r, a, b) => {
        const g = new T5.CylinderGeometry(b ?? r, r, 1, 6, 1).translate(0, 0.5, 0);
        g.deleteAttribute("uv");
        return g;
      };
      UP = V3(0, 1, 0);
      span = (o, a, b) => {
        const d = b.clone().sub(a), l = d.length();
        o.position.copy(a);
        o.quaternion.setFromUnitVectors(UP, d.divideScalar(l || 1));
        if (o.isMesh) o.scale.set(1, l, 1);
      };
    }
  });

  // skirt.js
  function findHem(list, cx, H) {
    const full = new Uint8Array(60), hit = [];
    for (const g of list) {
      const P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count;
      for (let i = 0; i < n; i += 3) {
        hit.length = 0;
        for (let j = 0; j < 3; j++) {
          const a = ix ? ix.getX(i + j) : i + j, b = ix ? ix.getX(i + (j + 1) % 3) : i + (j + 1) % 3, xa = P.getX(a) - cx, xb = P.getX(b) - cx;
          if (xa * xb <= 0 && xa !== xb) {
            const t = xa / (xa - xb);
            hit.push(P.getY(a) + (P.getY(b) - P.getY(a)) * t);
          }
        }
        if (hit.length > 1) for (let y = Math.max(0, Math.min(...hit) / H * 100 | 0), e = Math.min(59, Math.max(...hit) / H * 100 | 0); y <= e; y++) full[y] = 1;
      }
    }
    let low = 42, gap = 0;
    for (let y = 42; y >= 0 && gap < 4; y--) if (full[y]) {
      low = y;
      gap = 0;
    } else gap++;
    return low > 35 ? null : low / 100 * H;
  }
  function hung(rest, bones, src) {
    const p = (k) => rest[k].p, hip = p("pelvis"), back = src.pelvis.q.clone().invert();
    return { H: p("head").y / 0.89, strips: Array.from({ length: N }, (_, k) => V4(Math.sin(k / N * Math.PI * 2), 0, Math.cos(k / N * Math.PI * 2)).applyQuaternion(back)), up: bones.root.quaternion.clone().invert(), down: V4(0, -1, 0).applyQuaternion(back), legs: ["l", "r"].map((s) => ["thigh_", "calf_", "foot_", "ball_"].map((k) => p(k + s).clone().sub(hip).applyQuaternion(back))), still: Object.fromEntries(["pelvis", "thigh_l", "calf_l", "thigh_r", "calf_r"].map((k) => [k, bones[k].quaternion.clone()])) };
  }
  function dress(list, rest, bones, src, names, skin = [], { low: floor, legs: stouter = 1 } = {}) {
    const count = names.length;
    const p = (k) => rest[k].p, hip = p("pelvis"), H = p("head").y / 0.89, hem = findHem(list, hip.x, H);
    if (hem === null) return null;
    const top = p("thigh_l").y + 0.034 * H, knee = p("calf_l").y, cut = Math.min(top - 0.5 * (top - hem), Math.max(knee, hem + 0.05 * H)), far = Array.from({ length: N }, () => []), legs = ["l", "r"].map((s) => ["thigh_", "calf_", "foot_", "ball_"].map((k) => p(k + s)));
    const calf = hem > 0.16 * H ? list.flatMap((g) => {
      const P = g.attributes.position, o = [];
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i);
        if (y > 0.1 * H && y < Math.min(hem - 0.02 * H, knee)) o.push(Math.min(...legs.map((L) => Math.hypot(P.getX(i) - L[1].x - (L[2].x - L[1].x) * (L[1].y - y) / (L[1].y - L[2].y), P.getZ(i) - L[1].z - (L[2].z - L[1].z) * (L[1].y - y) / (L[1].y - L[2].y)))));
      }
      return o;
    }).sort((a2, b2) => a2 - b2) : [], stout = calf.length > 20 ? clamp3(calf[calf.length * 0.7 | 0] / (0.034 * H), 1, 2.2) : 1;
    const thick = (y) => stouter * stout * H * (y > knee ? 0.036 + 0.016 * clamp3((y - knee) / (top - knee), 0, 1) : 0.024 + 0.012 * clamp3(y / knee, 0, 1)), a = V4(), b = V4(), off = (v2) => {
      let d = 9;
      for (const L of legs) for (let i = 0; i < 3; i++) {
        a.copy(v2).sub(L[i]);
        b.copy(L[i + 1]).sub(L[i]);
        const t = clamp3(a.dot(b) / b.lengthSq(), 0, i < 2 ? 1 : 2.2);
        d = Math.min(d, a.addScaledVector(b, -t).length());
      }
      return d;
    };
    const armed = (g, i) => {
      let arm = 0;
      for (let j = 0; j < 4; j++) if (/arm|hand|_0\d_|^spine_03$/.test(names[g.attributes.skinIndex.getComponent(i, j)])) arm += g.attributes.skinWeight.getComponent(i, j);
      return arm;
    };
    const loose = (v2) => v2.y > top + 0.025 * H || v2.y < (floor ?? hem - 0.015 * H) ? 0 : step2(1.12, 1.5, off(v2) / (v2.y < hem - 0.015 * H ? Math.max(0.06 * H, thick(v2.y)) : thick(v2.y))) * (1 - step2(top - 0.045 * H, top + 0.02 * H, v2.y)), v = V4(), found = [];
    for (const g of list) {
      const P = g.attributes.position, L = new Float32Array(P.count);
      for (let i = 0; i < P.count; i++) {
        L[i] = loose(v.fromBufferAttribute(P, i));
        if (L[i]) L[i] *= 1 - step2(0.1, 0.5, armed(g, i));
        if (L[i] > 0.5) {
          const r = Math.hypot(v.x - hip.x, v.z - hip.z);
          far[Math.round(Math.atan2(v.x - hip.x, v.z - hip.z) / Math.PI * 4 + 8) % N].push([v.y, r]);
        }
      }
      found.push(L);
    }
    if (far.filter((f) => f.length > 2).length < 4) return null;
    const mid = (f, y, or) => {
      const n = f.filter((q) => Math.abs(q[0] - y) < 0.05 * H).map((q) => q[1]).sort((x, y2) => x - y2);
      return n.length ? n[n.length >> 1] : or;
    };
    if (far.every((f) => f.length > 2)) for (const g of skin) {
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        const f = 0.45 * step2(hem + 0.03 * H, hem + 0.1 * H, v.y) * (1 - step2(top - 0.03 * H, top + 0.03 * H, v.y));
        if (!f || armed(g, i) > 0.05) continue;
        const L = legs[v.x > hip.x === legs[0][0].x > hip.x ? 0 : 1], n = v.y > knee ? 0 : 1, t = (L[n].y - v.y) / (L[n].y - L[n + 1].y);
        P.setXYZ(i, v.x + f * (L[n].x + (L[n + 1].x - L[n].x) * t - v.x), v.y, v.z + f * (L[n].z + (L[n + 1].z - L[n].z) * t - v.z));
      }
    }
    const turn2 = src.pelvis.q, back = turn2.clone().invert(), made3 = [], strips = [];
    for (let k = 0; k < N; k++) {
      const an = k / N * Math.PI * 2, o = V4(Math.sin(an), 0, Math.cos(an)), r = mid(far[k], top - 0.04 * H, 0.085 * H), A = hip.clone().setY(top).addScaledVector(o, Math.min(r, 0.1 * H)), B = hip.clone().setY(cut).addScaledVector(o, mid(far[k], cut, r));
      const w = [A, B].map((q) => M4().compose(q, turn2, V4(1, 1, 1)));
      let up2 = bones.pelvis;
      const at2 = [];
      for (let i = 0; i < 2; i++) {
        const n = new T6.Bone();
        n.name = `skirt_${k}_${i + 1}`;
        bones[n.name] = n;
        n.position.copy(i ? B.clone().sub(A) : A.clone().sub(hip)).applyQuaternion(back);
        up2.add(n);
        up2 = n;
        made3.push(n);
        at2.push(w[i].invert());
      }
      strips.push(at2);
    }
    const inverse = strips.flat();
    list.forEach((g, m) => {
      const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, L = found[m];
      for (let i = 0; i < P.count; i++) {
        if (!L[i]) continue;
        v.fromBufferAttribute(P, i);
        const t = (Math.atan2(v.x - hip.x, v.z - hip.z) / Math.PI * 4 + 8) % N, k = t | 0, f = t - k, low = 1 - step2(cut - 0.035 * H, cut + 0.035 * H, v.y), got = [];
        for (let j = 0; j < 4; j++) got.push([si.getComponent(i, j), sw.getComponent(i, j) * (1 - L[i])]);
        for (const [c, w] of [[k, 1 - f], [(k + 1) % N, f]]) got.push([count + c * 2, w * (1 - low) * L[i]], [count + c * 2 + 1, w * low * L[i]]);
        got.sort((x, y) => y[1] - x[1]);
        let sum = 0;
        for (let j = 0; j < 4; j++) sum += got[j][1];
        for (let j = 0; j < 4; j++) {
          si.setComponent(i, j, got[j][0]);
          sw.setComponent(i, j, got[j][1] / sum);
        }
      }
    });
    return { made: made3, inverse, ...hung(rest, bones, src) };
  }
  function drape(clip, bones, info, loop) {
    const { strips, H, down } = info, track = (k) => clip.tracks.find((t) => t.name === `${bones[k].name}.quaternion`), n = Math.max(1, Math.ceil(clip.duration * 30)), times = Array.from({ length: n + 1 }, (_, i) => i / n * clip.duration), read2 = (k) => {
      const t = track(k);
      if (!t) return () => info.still[k];
      const i = t.createInterpolant(new Float32Array(4)), q = Q4();
      return (s) => q.fromArray(i.evaluate(s));
    };
    const qp = read2("pelvis"), legs = ["l", "r"].map((s) => {
      const th = read2("thigh_" + s), ca = read2("calf_" + s);
      return (t) => {
        const a = bones["thigh_" + s].position, q = th(t).clone(), b = a.clone().add(bones["calf_" + s].position.clone().applyQuaternion(q)), c = b.clone().add(bones["foot_" + s].position.clone().applyQuaternion(q.multiply(ca(t))));
        return [a, b, c];
      };
    }), stand2 = info.legs, out = strips.map(() => [[], []]);
    for (const t of times) {
      const g = V4(0, -1, 0).applyQuaternion(info.up).applyQuaternion(qp(t).clone().invert()), up2 = step2(0.4, 0.8, g.dot(down)), L = legs.map((f) => f(t)), D = strips.map((o, k) => {
        const side = down.clone().cross(o), lean = Math.atan2(g.dot(o), Math.max(0.2, g.dot(down))) * up2, ang = (a, b) => Math.atan2(b.dot(o) - a.dot(o), Math.max(0.02 * H, b.dot(down) - a.dot(down))), hang = bones[`skirt_${k}_1`].position;
        let one2 = lean * 0.6, two2 = lean * 0.9;
        L.forEach((l, i) => {
          const near = 1 - step2(0.05 * H, 0.19 * H, Math.abs(l[1].clone().sub(hang).dot(side))), low = 1 - step2(0.05 * H, 0.22 * H, Math.abs(l[2].clone().sub(hang).dot(side)));
          const lift = ang(l[0], l[1]) - ang(stand2[i][0], stand2[i][1]);
          one2 = Math.max(one2, near * (lift + (lift > 0 ? 0.4 * (1 - Math.cos(lift)) : 0)));
          const kick = ang(l[1], l[2]) - ang(stand2[i][1], stand2[i][2]);
          two2 = Math.max(two2, low * (kick + (kick > 0 ? 0.3 * (1 - Math.cos(kick)) : 0)));
        });
        return [ease2(one2), ease2(two2)];
      });
      for (let j = 0; j < 2; j++) {
        const was2 = D.map((d) => d[j]);
        D.forEach((d, k) => d[j] = Math.max(was2[k], 0.7 * was2[(k + 1) % N], 0.7 * was2[(k + N - 1) % N]));
      }
      D.forEach((d, k) => {
        out[k][0].push(d[0]);
        out[k][1].push(d[1] - d[0]);
      });
    }
    const soft = (a) => {
      for (let r = 0; r < 2; r++) {
        const w = a.slice(), e = a.length - 1;
        for (let i = 0; i <= e; i++) a[i] = (w[i ? i - 1 : loop ? e - 1 : 0] + 2 * w[i] + w[i < e ? i + 1 : loop ? 1 : e]) / 4;
      }
      return a;
    }, add = [];
    strips.forEach((o, k) => {
      const axis = down.clone().cross(o).normalize();
      out[k].forEach((a, j) => add.push(new T6.QuaternionKeyframeTrack(`skirt_${k}_${j + 1}.quaternion`, times, soft(a).flatMap((x) => Q4().setFromAxisAngle(axis, x).toArray()))));
    });
    return new T6.AnimationClip(clip.name, clip.duration, [...clip.tracks, ...add]);
  }
  var T6, V4, Q4, M4, clamp3, step2, N, ease2;
  var init_skirt = __esm({
    "skirt.js"() {
      T6 = __toESM(require_three());
      V4 = (x = 0, y = 0, z = 0) => new T6.Vector3(x, y, z);
      Q4 = () => new T6.Quaternion();
      M4 = () => new T6.Matrix4();
      clamp3 = (v, a, b) => Math.max(a, Math.min(b, v));
      step2 = (a, b, v) => {
        v = clamp3((v - a) / (b - a), 0, 1);
        return v * v * (3 - 2 * v);
      };
      N = 8;
      ease2 = (a) => a > 0.9 ? 0.9 + 0.5 * Math.tanh((a - 0.9) / 0.5) : Math.max(-0.5, a);
    }
  });

  // handed:{ LOOKS: { includes: () => true } }
  var require_LOOKS_includes_true = __commonJS({
    "handed:{ LOOKS: { includes: () => true } }"(exports, module) {
      module.exports = { LOOKS: { includes: () => true } };
    }
  });

  // handed:__given.mainstreet?.cartoon ?? {}
  var require_given_mainstreet = __commonJS({
    "handed:__given.mainstreet?.cartoon ?? {}"(exports, module) {
      module.exports = __given.mainstreet?.cartoon ?? {};
    }
  });

  // handed:__given.mainstreet ?? { WEAR: {} }
  var require_given = __commonJS({
    "handed:__given.mainstreet ?? { WEAR: {} }"(exports, module) {
      module.exports = __given.mainstreet ?? { WEAR: {} };
    }
  });

  // handed:{}
  var require__ = __commonJS({
    "handed:{}"(exports, module) {
      module.exports = {};
    }
  });

  // rig.js
  function bounds(o) {
    const b = new T7.Box3(), v = V5();
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.isSkinnedMesh && m.skeleton.update();
      const n = m.geometry.attributes.position.count, step3 = Math.max(1, n >> 14);
      for (let i = 0; i < n; i += step3) b.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld));
    });
    if (b.isEmpty()) o.traverse((m) => m.isBone && b.expandByPoint(m.getWorldPosition(v)));
    return b;
  }
  function floats(g) {
    for (const k of ["position", "normal", "tangent"]) {
      const a = g.attributes[k];
      if (!a || a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j);
      g.setAttribute(k, new T7.BufferAttribute(out, a.itemSize));
    }
    return g;
  }
  function cloud(wrap, N2) {
    const P = [], v = V5(), n1 = V5(), n2 = V5();
    wrap.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry, a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count, T32 = [V5(), V5(), V5()];
      for (let i = 0; i < n; i += 3) {
        for (let j = 0; j < 3; j++) T32[j].fromBufferAttribute(a, ix ? ix.getX(i + j) : i + j).applyMatrix4(m.matrixWorld);
        const L = Math.max(T32[0].distanceTo(T32[1]), T32[1].distanceTo(T32[2]), T32[0].distanceTo(T32[2])), k = Math.min(24, Math.ceil(L / 0.012));
        if (N2) n1.subVectors(T32[1], T32[0]).cross(n2.subVectors(T32[2], T32[0])).normalize().multiplyScalar(m.matrixWorld.determinant() < 0 ? -1 : 1);
        for (let x = 0; x <= k; x++) for (let y = 0; y <= k - x; y++) {
          v.copy(T32[0]).multiplyScalar(1 - (x + y) / (k || 1)).addScaledVector(T32[1], x / (k || 1)).addScaledVector(T32[2], y / (k || 1));
          P.push(v.x, v.y, v.z);
          N2?.push(n1.x, n1.y, n1.z);
        }
      }
    });
    return P;
  }
  function web(wrap) {
    const ids = /* @__PURE__ */ new Map(), P = [], links = [], v = V5();
    wrap.traverse((m) => {
      if (!m.isMesh) return;
      const a = m.geometry.attributes.position, ix = m.geometry.index, who = new Uint32Array(a.count);
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld);
        const k = `${Math.round(v.x * 2e3)},${Math.round(v.y * 2e3)},${Math.round(v.z * 2e3)}`;
        if (!ids.has(k)) {
          ids.set(k, P.length);
          P.push(v.clone());
          links.push([]);
        }
        who[i] = ids.get(k);
      }
      for (let i = 0, n = ix ? ix.count : a.count; i < n; i += 3) for (let j = 0; j < 3; j++) {
        const p = who[ix ? ix.getX(i + j) : i + j], q = who[ix ? ix.getX(i + (j + 1) % 3) : i + (j + 1) % 3];
        if (p !== q) {
          links[p].push(q);
          links[q].push(p);
        }
      }
    });
    return { P, links };
  }
  function hand(G, wrist, elbow, H, s, hint) {
    const { P, links } = G, a = wrist.clone().sub(elbow).normalize(), D = /* @__PURE__ */ new Map(), d = V5(), along2 = (p) => d.copy(p).sub(wrist).dot(a), wideOf = (p) => {
      const t = along2(p);
      return d.addScaledVector(a, -t).length();
    }, heap = [], push = (k, i) => {
      heap.push([k, i]);
      let c2 = heap.length - 1;
      while (c2 && heap[c2 >> 1][0] > heap[c2][0]) {
        [heap[c2 >> 1], heap[c2]] = [heap[c2], heap[c2 >> 1]];
        c2 >>= 1;
      }
    }, pop = () => {
      const r = heap[0], l = heap.pop();
      if (heap.length) {
        heap[0] = l;
        let c2 = 0;
        for (; ; ) {
          let m = c2;
          for (const n2 of [2 * c2, 2 * c2 + 1]) if (n2 < heap.length && heap[n2][0] < heap[m][0]) m = n2;
          if (m === c2) break;
          [heap[m], heap[c2]] = [heap[c2], heap[m]];
          c2 = m;
        }
      }
      return r;
    };
    const ring = /* @__PURE__ */ new Set();
    P.forEach((p, i) => {
      if (Math.abs(along2(p)) < 0.016 * H && wideOf(p) < 0.05 * H) ring.add(i);
    });
    const loops = [];
    while (ring.size) {
      const loop = [ring.values().next().value];
      ring.delete(loop[0]);
      for (let n2 = 0; n2 < loop.length; n2++) for (const j of links[loop[n2]]) if (ring.delete(j)) loop.push(j);
      const c2 = loop.reduce((q, i) => q.add(P[i]), V5()).divideScalar(loop.length);
      if (loop.length > 3) loops.push([c2.distanceTo(wrist), loop]);
    }
    loops.sort((x, y) => x[0] - y[0]);
    for (const [far, loop] of loops) if (far < 0.022 * H || loop === loops[0][1] && far < 0.05 * H) for (const i of loop) {
      D.set(i, Math.max(0, along2(P[i])));
      push(D.get(i), i);
    }
    const ok = (p) => {
      const t = along2(p);
      return t > -0.016 * H && t < 0.22 * H && wideOf(p) < Math.min(0.09, 0.036 + 0.9 * Math.max(0, t / H)) * H;
    };
    const grow = () => {
      while (heap.length) {
        const [k, i] = pop();
        if (k > D.get(i)) continue;
        for (const j of links[i]) {
          if (!ok(P[j])) continue;
          const n2 = k + P[i].distanceTo(P[j]);
          if (n2 < (D.get(j) ?? 1e9) - 1e-7) {
            D.set(j, n2);
            push(n2, j);
          }
        }
      }
    };
    grow();
    if (D.size < 40 || Math.max(...D.values()) < 0.045 * H) {
      D.clear();
      P.forEach((p, i) => {
        if (Math.abs(along2(p)) < 0.035 * H && wideOf(p) < 0.06 * H) {
          D.set(i, Math.max(0, along2(p)));
          push(D.get(i), i);
        }
      });
      if (D.size < 4) return null;
      grow();
    }
    const order = [...D.entries()].sort((x, y) => y[1] - x[1]), L = order[0][1];
    if (L < 0.045 * H || order.length < 40 || order.filter((o) => o[1] > 0.3 * L && o[1] < 0.62 * L).length < 8) return null;
    const team = /* @__PURE__ */ new Map(), found = [], find = (c2) => {
      while (c2.into) c2 = c2.into;
      return c2;
    };
    for (const [i, k] of order) {
      const near = [...new Set(links[i].filter((j) => team.has(j)).map((j) => find(team.get(j))))].sort((x, y) => y.top - x.top);
      if (!near.length) {
        team.set(i, { top: k, tip: P[i], own: [i], n: 0 });
        continue;
      }
      const A = near[0];
      for (const B of near.slice(1)) {
        if (B.top - k > 0.085 * L && B.top > 0.4 * L) {
          for (const c2 of [A, B]) if (!c2.n) {
            c2.n = 1;
            c2.f = { tip: c2.tip, top: c2.top, web: k, own: c2.own.slice() };
            found.push(c2.f);
          }
          A.last = B.n === 1 ? B.f : A.n === 1 ? A.f : null;
          A.n += B.n;
        } else if (B.n) A.n += B.n;
        if (A.own.length < 4e3) A.own.push(...B.own);
        B.into = A;
      }
      A.own.push(i);
      team.set(i, A);
    }
    const mean = (l) => l.reduce((q, i) => q.add(P[i]), V5()).divideScalar(l.length || 1), all = order.map((o) => o[0]), hub = find(team.get(all[0]));
    let thumb = found.length > 1 ? hub.last : null, rest = found.filter((f) => f !== thumb);
    if (rest.length > 4) rest = rest.sort((x, y) => y.top - y.web - (x.top - x.web)).slice(0, 4);
    for (const f of found) {
      const span3 = f.top - f.web;
      f.root = mean(f.own.filter((i) => D.get(i) < f.web + 0.25 * span3));
      f.line = [0, 1, 2, 3].map((n2) => mean(f.own.filter((i) => {
        const t = (D.get(i) - f.web) / span3;
        return t >= n2 / 4 && t <= (n2 + 1) / 4;
      }))).filter((p) => p.lengthSq() > 0);
      f.dir = f.tip.clone().sub(f.root).normalize();
    }
    let F = (rest.length ? rest.reduce((q, f) => q.add(f.tip), V5()).divideScalar(rest.length) : mean(all.slice(0, all.length >> 3))).sub(wrist).normalize();
    if (thumb && thumb.dir.dot(F) > 0.97 && thumb.top > 0.86 * L) {
      rest.push(thumb);
      thumb = null;
    }
    if (hint) {
      const l = [...rest, ...thumb ? [thumb] : []].sort((x, y) => y.root.dot(hint) - x.root.dot(hint));
      thumb = l.length > 2 && l[0].dir.dot(F) < 0.95 ? l.shift() : null;
      rest = l;
    }
    const like = V5(-a.y * s, a.x * s, 0).normalize().multiplyScalar(0.55).add(V5(0, 0, 0.83)), body = all.filter((i) => D.get(i) > 0.3 * L && D.get(i) < 0.62 * L && !thumb?.own.includes(i)), c = mean(body);
    let U;
    if (hint) U = hint.clone();
    else if (thumb) {
      U = thumb.root.clone().lerp(thumb.tip, 0.3).sub(c);
      if (rest.length === 4) {
        const far = rest.flatMap((a2) => rest.map((b) => b.root.clone().sub(a2.root))).sort((a2, b) => b.lengthSq() - a2.lengthSq())[0];
        far.addScaledVector(F, -far.dot(F)).normalize();
        if (far.dot(U) < 0) far.negate();
        U.addScaledVector(F, -U.dot(F)).normalize();
        if (far.dot(U) > 0.25) U.add(far);
      }
    } else {
      const m = new T7.Matrix3(), e = [0, 0, 0, 0, 0, 0];
      for (const i of body) {
        d.copy(P[i]).sub(c);
        d.addScaledVector(F, -d.dot(F));
        e[0] += d.x * d.x;
        e[1] += d.x * d.y;
        e[2] += d.x * d.z;
        e[3] += d.y * d.y;
        e[4] += d.y * d.z;
        e[5] += d.z * d.z;
      }
      m.set(e[0], e[1], e[2], e[1], e[3], e[4], e[2], e[4], e[5]);
      U = like.clone();
      for (let i = 0; i < 24; i++) U.applyMatrix3(m).normalize();
      if (U.dot(like) < 0) U.negate();
    }
    U.addScaledVector(F, -U.dot(F)).normalize();
    const n = V5(-a.y * s, a.x * s, 0).normalize(), lean = Math.atan2(U.dot(n), U.z) * 180 / Math.PI, plain2 = thumb && rest.length > 2 && rest.reduce((q, f) => q + f.web, 0) / rest.length - thumb.web > 0.08 * L;
    if (!hint && Math.abs(lean - 20) > (plain2 ? 125 : 95)) return hand(G, wrist, elbow, H, s, U.negate());
    const J = {}, put3 = (name, tip2, line2, len) => {
      const pts = [tip2, ...line2.slice().reverse()], go = (q) => {
        let left = q, at2 = pts[0].clone();
        for (let i = 1; i < pts.length; i++) {
          const l = pts[i].distanceTo(at2);
          if (l >= left) return at2.lerp(pts[i], left / l);
          left -= l;
          at2 = pts[i].clone();
        }
        return at2.addScaledVector(wrist.clone().sub(at2).normalize(), left);
      };
      [1, 0.54, 0.27, 0].forEach((q, n2) => J[`${name}_${n2 < 3 ? "0" + (n2 + 1) : "tip"}_${s > 0 ? "l" : "r"}`] = go(len * q));
    };
    const LEN = { index: 0.5, middle: 0.53, ring: 0.5, pinky: 0.42 };
    const row = rest.length === 4 && rest.slice().sort((x, y) => y.root.dot(U) - x.root.dot(U)), across = row && row[0].root.clone().sub(row[3].root);
    if (row && across.addScaledVector(F, -across.dot(F)).normalize().dot(U) > 0.7) rest.sort((x, y) => y.root.dot(U) - x.root.dot(U)).forEach((f, i) => put3(FINGERS[i], f.tip, f.line, Math.max(LEN[FINGERS[i]] * L, (f.top - f.web) * 1.15)));
    else {
      const palm = body.map((i) => d.copy(P[i]).sub(wrist).dot(U)).sort((x, y) => x - y), lo = palm[palm.length * 0.04 | 0], hi = palm[palm.length * 0.96 | 0], own = new Set(thumb?.own);
      FINGERS.forEach((n2, i) => {
        const x = hi + (lo - hi) * (i + 0.5) / 4, lane = all.filter((j) => !own.has(j) && D.get(j) > 0.5 * L && Math.abs(d.copy(P[j]).sub(wrist).dot(U) - x) < (hi - lo) / 7), tip2 = lane.length ? mean(lane.slice(0, Math.max(1, lane.length >> 4))) : wrist.clone().addScaledVector(F, LEN[n2] * 1.85 * L).addScaledVector(U, x), half = lane.filter((j) => D.get(j) < 0.8 * L), mid = half.length ? mean(half) : lerp(wrist, tip2, 0.7);
        put3(n2, tip2, [mid], LEN[n2] * L);
      });
    }
    const side = s > 0 ? "l" : "r", span2 = body.map((i) => d.copy(P[i]).sub(c).dot(U)).sort((x, y) => x - y), wide2 = span2[span2.length * 0.95 | 0] - span2[span2.length * 0.05 | 0], row4 = FINGERS.map((n2) => J[`${n2}_01_${side}`]), hubs = row4.reduce((q, p) => q.add(p), V5()).divideScalar(4);
    row4.forEach((p, i) => {
      const f = d.copy(p).sub(hubs).dot(F);
      p.copy(hubs).addScaledVector(F, f).addScaledVector(U, wide2 * (0.36 - 0.24 * i));
    });
    if (thumb) put3("thumb", thumb.tip, thumb.line, Math.max(0.58 * L, (thumb.top - thumb.web) * 1.6));
    else put3("thumb", wrist.clone().addScaledVector(F, 0.55 * L).addScaledVector(U, 0.34 * L), [wrist.clone().addScaledVector(F, 0.3 * L).addScaledVector(U, 0.2 * L)], 0.55 * L);
    return { J, U, lean: Math.round(lean) + (plain2 ? "" : "?") + (hint ? "!" : ""), seen: found.length };
  }
  function armpit(P, cx, H, tip2, s) {
    const w = 0.01 * H, cols = /* @__PURE__ */ new Map(), rows = [];
    for (let i = 0; i < P.length; i += 3) {
      const c = (P[i] - cx) * s / w | 0;
      if ((P[i] - cx) * s > 0) (cols.get(c) || cols.set(c, []).get(c)).push(P[i + 1], P[i + 2]);
    }
    let y = tip2.y, z = tip2.z;
    for (let c = tip2.x / w | 0; c > 2; c--) {
      const l = cols.get(c);
      if (!l) break;
      const on = /* @__PURE__ */ new Map();
      for (let i = 0; i < l.length; i += 2) if (Math.abs(l[i + 1] - z) < 0.085 * H) {
        const b = l[i] / w | 0, q = on.get(b) || [9, -9];
        q[0] = Math.min(q[0], l[i + 1]);
        q[1] = Math.max(q[1], l[i + 1]);
        on.set(b, q);
      }
      let m = y / w | 0;
      for (let d = 0; d < 5 && !on.has(m); d++) m = (y / w | 0) + (d & 1 ? -1 : 1) * (d / 2 + 1 | 0);
      if (!on.has(m)) break;
      let lo = m, hi = m;
      while (on.has(lo - 1) || on.has(lo - 2)) lo--;
      while (on.has(hi + 1) || on.has(hi + 2)) hi++;
      const thick = (hi - lo + 1) * w, last2 = rows.slice(-7).map((r) => r.thick).sort((a, b) => a - b), usual = last2[last2.length >> 1];
      if (rows.length > 11 && thick > 1.45 * usual && thick > usual + 0.035 * H) {
        const near = rows.slice(-9), a = near[0], b = near.at(-1), run = a.x - b.x, up2 = (b.y - a.y) / run, deep = (b.z - a.z) / run;
        if (tip2.x - b.x < 0.12 * H || Math.abs(up2) > 2) return null;
        const across = usual / Math.hypot(1, up2), x = b.x - 0.3 * across;
        return { x, y: b.y + up2 * (b.x - x), z: b.z + deep * (b.x - x), across, pit: b.x, rows };
      }
      let front = 9, back = -9;
      for (let b = lo; b <= hi; b++) {
        const q = on.get(b);
        if (q) {
          front = Math.min(front, q[0]);
          back = Math.max(back, q[1]);
        }
      }
      y = (lo + hi + 1) / 2 * w;
      z = (front + back) / 2;
      rows.push({ x: (c + 0.5) * w, y, z, thick, front, back });
    }
    return null;
  }
  function guess(wrap, set = {}, { skirt, tied } = {}) {
    const b = bounds(wrap), H = b.max.y, cx = (b.min.x + b.max.x) / 2, P = without(cloud(wrap), boxed(tied, cx, true)), each = (f) => {
      for (let i = 0; i < P.length; i += 3) f(P[i] - cx, P[i + 1], P[i + 2]);
    }, mid = (test) => {
      const lo = V5(9, 9, 9), hi = V5(-9, -9, -9);
      let n = 0;
      each((x, y, z) => {
        if (test(x, y, z)) {
          n++;
          lo.min(V5(x, y, z));
          hi.max(V5(x, y, z));
        }
      });
      return n ? { c: lo.clone().add(hi).multiplyScalar(0.5), lo, hi, n } : null;
    };
    let crotch = Infinity;
    each((x, y) => {
      if (Math.abs(x) < 0.012 * H && y > 0.2 * H) crotch = Math.min(crotch, y);
    });
    if (!(crotch > (skirt === false ? 0.2 : 0.43) * H && crotch < 0.56 * H)) crotch = 0.475 * H;
    const shin = Math.min(0.28 * H, 0.6 * crotch);
    const wide2 = Array(100).fill(0);
    each((x, y) => {
      const i = clamp4(y / H * 100 | 0, 0, 99);
      wide2[i] = Math.max(wide2[i], Math.abs(x));
    });
    let neck = 86;
    for (let i = 72; i < 93; i++) if (wide2[i] + Math.abs(i - 85) * 6e-4 * H < wide2[neck] + Math.abs(neck - 85) * 6e-4 * H) neck = i;
    neck = neck / 100 * H;
    const body = mid((x, y) => y > crotch + 0.16 * H && y < crotch + 0.2 * H && Math.abs(x) < 0.16 * H), J = { seen: {} }, pit = clamp4(body ? body.hi.x : 0.1 * H, 0.075 * H, 0.12 * H), G = web(wrap);
    for (const s of [1, -1]) {
      const k = s > 0 ? "_l" : "_r", tip2 = V5();
      each((x, y, z) => {
        if (x * s > tip2.x && y > 0.35 * H) tip2.set(x * s, y, z);
      });
      const sh = V5(pit * 0.98, neck - 0.05 * H, 0);
      sh.z = mid((x, y) => Math.abs(y - sh.y) < 0.02 * H && Math.abs(x) < pit)?.c.z ?? 0;
      const arm = mid((x, y) => x * s > pit * 1.45 && x * s < pit * 1.6 && y > 0.5 * H);
      if (arm && arm.hi.y - arm.lo.y < 0.14 * H) {
        arm.c.x *= s;
        sh.copy(arm.c).lerp(tip2, (pit * 0.98 - arm.c.x) / (tip2.x - arm.c.x));
      }
      const top = neck - 0.055 * H;
      let out = 0;
      each((x, y) => {
        if (Math.abs(y - top) < 0.012 * H) out = Math.max(out, x * s);
      });
      const hangs = out < 0.21 * H && top - tip2.y > 0.92 * (tip2.x - 0.74 * out);
      if (hangs) {
        sh.set(0.74 * out, top, 0);
        sh.z = mid((x, y) => Math.abs(y - top) < 0.02 * H && Math.abs(x * s - sh.x) < 0.03 * H)?.c.z ?? 0;
      }
      sh.x *= s;
      tip2.x *= s;
      const clear2 = armpit(P, cx, H, V5(Math.abs(tip2.x), tip2.y, tip2.z), s);
      if (clear2) sh.set(clear2.x * s, clear2.y, clear2.z);
      for (let n = 0, go = V5(), q = V5(); n < 6; n++) {
        go.copy(tip2).sub(sh);
        const l = go.length(), end = V5();
        let far = l + 4e-3 * H, m = 0;
        go.normalize();
        each((x, y, z) => {
          q.set(x, y, z).sub(sh);
          const t = q.dot(go);
          if (t > far && t < l + 0.05 * H && q.addScaledVector(go, -t).length() < 0.045 * H) far = t;
        });
        if (l > (hangs ? 0.42 : 0.37) * H || far <= l + 5e-3 * H || far > (hangs ? 0.48 : 0.43) * H) break;
        each((x, y, z) => {
          q.set(x, y, z).sub(sh);
          const t = q.dot(go);
          if (t > far - 0.012 * H && t <= far && q.addScaledVector(go, -t).length() < 0.06 * H) {
            end.add(V5(x, y, z));
            m++;
          }
        });
        if (!m) break;
        tip2.copy(end.divideScalar(m));
      }
      const len = tip2.clone().sub(sh), at2 = (t) => {
        const p = sh.clone().addScaledVector(len, t), d = len.clone().normalize(), c = mid((x, y, z) => Math.abs(V5(x, y, z).sub(p).dot(d)) < 0.012 * H && V5(x, y, z).distanceTo(p) < (hangs ? 0.06 : 0.09) * H);
        return c ? c.c : p;
      }, w = 1 - 0.105 * H / len.length(), up2 = J["upperarm" + k] = sh, ha = J["hand" + k] = at2(w), el = J["lowerarm" + k] = lerp(up2, ha, 0.54);
      el.lerp(at2(0.54 * w), 0.7).z -= 6e-3 * H;
    }
    {
      const top = (J.upperarm_l.y + J.upperarm_r.y) / 2;
      if (neck > top + 0.1 * H) neck = top + 0.08 * H;
    }
    J.neck_01 = V5(0, neck - 0.01 * H, mid((x, y) => Math.abs(y - neck) < 0.015 * H && Math.abs(x) < 0.08 * H)?.c.z ?? 0);
    J.chin = V5(0, neck + 0.035 * H, J.neck_01.z);
    const leg = (y) => mid((x, yy) => x > 8e-3 * H && Math.abs(yy - y) < 0.012 * H && x < 0.3 * H)?.c, hip = leg(crotch - 0.05 * H) || V5(0.055 * H, 0, 0), ank = leg(0.075 * H) || V5(0.06 * H, 0, 0), kn = leg(shin - 5e-3 * H) || hip;
    J.pelvis = V5(0, crotch + 0.065 * H, hip.z);
    for (const [s, k] of [[1, "_l"], [-1, "_r"]]) {
      const sole = [], c = V5();
      each((x, y, z) => {
        if (x * s > 4e-3 * H && x * s < 0.3 * H && y < 0.022 * H) {
          sole.push([x, z]);
          c.add(V5(x, 0, z));
        }
      });
      const middle = (j) => sole.map((p) => p[j]).sort((x, y) => x - y)[sole.length >> 1];
      for (let n = 0; n < 2 && sole.length; n++) {
        const X = middle(0), Z = middle(1);
        sole.splice(0, sole.length, ...sole.filter((p) => Math.hypot(p[0] - X, p[1] - Z) < (skirt === false ? 0.19 : 0.13) * H));
      }
      c.set(0, 0, 0);
      for (const p of sole) c.add(V5(p[0], 0, p[1]));
      c.divideScalar(sole.length || 1);
      let a = 0, d = 0, e = 0;
      for (const [x, z] of sole) {
        a += (x - c.x) ** 2;
        d += (z - c.z) ** 2;
        e += (x - c.x) * (z - c.z);
      }
      const an = 0.5 * Math.atan2(2 * e, d - a), go = V5(Math.sin(an), 0, Math.cos(an)), pick = (l, f2) => l[(l.length - 1) * f2 | 0], along2 = sole.map(([x, z]) => (x - c.x) * go.x + (z - c.z) * go.z).sort((x, y) => x - y), over2 = sole.map(([x, z]) => (x - c.x) * go.z - (z - c.z) * go.x).sort((x, y) => x - y), heel = pick(along2, 0.01), len = pick(along2, 0.99) - heel, wide3 = pick(over2, 0.98) - pick(over2, 0.02), print = sole.length > 30 && len > 0.08 * H && len < 0.24 * H && wide3 < 0.8 * len && go.z > 0.5, side = (p) => V5(p.x * s, p.y, p.z), near = (y, p, r) => mid((x, yy, z) => Math.abs(yy - y) < 0.012 * H && Math.hypot(x - p.x, z - p.z) < r && x * s > 4e-3 * H)?.c || p;
      const foot = print ? c.clone().addScaledVector(go, heel + 0.27 * len) : side(ank), top = side(hip).setX(clamp4(hip.x, 0.035 * H, 0.085 * H) * s), f = print ? near(0.075 * H, foot, 0.05 * H).clone().lerp(foot, 0.5) : foot, q = lerp(f, top, 0.5), knee = print ? near(shin - 5e-3 * H, q, 0.07 * H) : side(kn);
      J["thigh" + k] = V5(top.x * 0.95, crotch + 0.045 * H, hip.z);
      J["foot" + k] = V5(f.x, 0.055 * H, f.z - 4e-3 * H);
      J["calf" + k] = V5(knee.x, shin, knee.z + 4e-3 * H);
      J["ball" + k] = print ? c.clone().addScaledVector(go, heel + 0.72 * len).setY(0.012 * H) : J["foot" + k].clone().add(V5(0, -0.043 * H, 0.08 * H));
    }
    {
      const [a, b2] = ["_l", "_r"].map((k) => ({ k, up: J["upperarm" + k], el: J["lowerarm" + k], ha: J["hand" + k] })), bend = (t) => t.el.clone().sub(t.up).angleTo(t.ha.clone().sub(t.el)), far = (p, q) => Math.hypot(p.x + q.x, p.y - q.y, p.z - q.z);
      if (far(a.up, b2.up) > 0.02 * H && far(a.ha, b2.ha) < 0.03 * H) {
        const [ok, off] = bend(a) < bend(b2) ? [a, b2] : [b2, a];
        off.up.set(-ok.up.x, ok.up.y, ok.up.z);
      }
    }
    for (const p of Object.values(J)) if (p.isVector3) p.x += cx;
    const put3 = () => {
      for (const [k, p] of Object.entries(set)) {
        if (!p) continue;
        const a = p.isVector3 ? p.toArray() : p, z = a[2] ?? mid((x, y) => Math.hypot(x + cx - a[0], y - a[1]) < 0.025 * H)?.c.z ?? J[k]?.z ?? 0, r = k.replace(/_l$/, "_r");
        J[k] = V5(a[0], a[1], z);
        if (r !== k && !set[r]) J[r] = V5(2 * cx - a[0], a[1], z);
      }
    };
    put3();
    const over = (p) => V5(-p.x, p.y, p.z), two2 = [[1, "_l"], [-1, "_r"]].map(([s, k]) => ({ s, k, f: hand(G, J["hand" + k], J["lowerarm" + k], H, s) })), sure = (t) => t.f ? 9 - 2 * Math.abs(5 - t.f.seen) + t.f.U.z * 0.5 : -99, [good, poor] = two2.sort((a, b2) => sure(b2) - sure(a));
    if (good.f && poor.f && over(poor.f.U).dot(good.f.U) < 0.75) poor.f = hand(G, J["hand" + poor.k], J["lowerarm" + poor.k], H, poor.s, over(good.f.U)) || poor.f;
    if (good.f && !poor.f) {
      const move = J["hand" + poor.k].clone().sub(over(J["hand" + good.k].clone().setX(J["hand" + good.k].x - cx)).setX(cx * 1 - (J["hand" + good.k].x - cx)));
      poor.f = { seen: 0, J: Object.fromEntries(Object.entries(good.f.J).map(([n, p]) => [n.replace(good.k, poor.k), V5(2 * cx - p.x, p.y, p.z).add(move)])) };
    }
    for (const t of two2) {
      J.seen[t.k] = t.f?.seen ?? 0;
      J.seen.lean = (J.seen.lean || "") + " " + t.f?.lean;
      if (t.f) Object.assign(J, t.f.J);
    }
    put3();
    J.middle = cx;
    return J;
  }
  var T7, V5, clamp4, lerp, FINGERS, ORDER, JOINTS, boxed, without, known2;
  var init_rig = __esm({
    "rig.js"() {
      T7 = __toESM(require_three());
      init_people();
      init_skirt();
      V5 = (x = 0, y = 0, z = 0) => new T7.Vector3(x, y, z);
      clamp4 = (v, a, b) => Math.max(a, Math.min(b, v));
      lerp = (a, b, t) => a.clone().lerp(b, t);
      FINGERS = ["index", "middle", "ring", "pinky"];
      ORDER = ["root", "pelvis"];
      for (let i = 0; i < ORDER.length; i++) for (const [k, p] of Object.entries(PARENT)) if (p === ORDER[i] && !ORDER.includes(k)) ORDER.push(k);
      JOINTS = ["chin", "neck_01", "pelvis", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "ball_l"];
      boxed = (tied, cx, bulk) => {
        const all = Object.entries(tied || {}).filter(([k]) => !bulk || /^spine/.test(k)).flatMap(([k, l]) => l.map((b) => [k, b]));
        return all.length && ((x, y, z) => {
          const other = 2 * cx - x;
          for (const [k, [a, b, c, d, e, f]] of all) if (y >= b && y <= e && z >= c && z <= f) {
            if (x >= a && x <= d) return k;
            if (other >= a && other <= d) return k.replace(/_l$/, "_r");
          }
        });
      };
      without = (P, test) => {
        if (!test) return P;
        const l = [];
        for (let i = 0; i < P.length; i += 3) if (!test(P[i], P[i + 1], P[i + 2])) l.push(P[i], P[i + 1], P[i + 2]);
        return l;
      };
      known2 = (wrap, text) => {
        const H = bounds(wrap).max.y / 1e4, J = {};
        for (const l of text.split(";")) {
          const [k, x, y, z] = l.split(" ");
          J[k] = y === void 0 ? x * H : V5(x * H, y * H, z * H);
        }
        return J;
      };
    }
  });

  // three/examples/jsm/utils/SkeletonUtils.js
  function clone(source) {
    const sourceLookup = /* @__PURE__ */ new Map();
    const cloneLookup = /* @__PURE__ */ new Map();
    const clone2 = source.clone();
    parallelTraverse(source, clone2, function(sourceNode, clonedNode) {
      sourceLookup.set(clonedNode, sourceNode);
      cloneLookup.set(sourceNode, clonedNode);
    });
    clone2.traverse(function(node) {
      if (!node.isSkinnedMesh) return;
      const clonedMesh = node;
      const sourceMesh = sourceLookup.get(node);
      const sourceBones = sourceMesh.skeleton.bones;
      clonedMesh.skeleton = sourceMesh.skeleton.clone();
      clonedMesh.bindMatrix.copy(sourceMesh.bindMatrix);
      clonedMesh.skeleton.bones = sourceBones.map(function(bone) {
        return cloneLookup.get(bone);
      });
      clonedMesh.bind(clonedMesh.skeleton, clonedMesh.bindMatrix);
    });
    return clone2;
  }
  function parallelTraverse(a, b, callback) {
    callback(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i], callback);
    }
  }
  var import_three2;
  var init_SkeletonUtils = __esm({
    "three/examples/jsm/utils/SkeletonUtils.js"() {
      import_three2 = __toESM(require_three());
    }
  });

  // given:three/addons/loaders/FBXLoader.js
  var require_FBXLoader = __commonJS({
    "given:three/addons/loaders/FBXLoader.js"(exports, module) {
      module.exports = __given.more;
    }
  });

  // given:three/addons/exporters/GLTFExporter.js
  var require_GLTFExporter = __commonJS({
    "given:three/addons/exporters/GLTFExporter.js"(exports, module) {
      module.exports = __given.more;
    }
  });

  // import.js
  var import_exports = {};
  __export(import_exports, {
    JOINTS: () => JOINTS,
    borrow: () => borrow,
    findBones: () => findBones,
    guess: () => guess,
    model: () => model,
    prepare: () => prepare,
    read: () => read,
    toGLB: () => toGLB
  });
  async function read(from, { kind, pictures = [] } = {}) {
    const file = typeof from !== "string", name = file ? from.name : from.startsWith("blob:") ? from.split("#")[1] : from.split(/[?#]/)[0], ext = (kind || name.split(".").pop()).toLowerCase();
    let data;
    if (file) data = await from.arrayBuffer();
    else {
      const r = await fetch(from);
      if (!r.ok) throw new Error(`Missing file: ${from}`);
      data = await r.arrayBuffer();
    }
    const base = file ? "" : from.replace(/[^/]*$/, "");
    if (ext === "glb" || ext === "gltf") {
      const { GLTFLoader: GLTFLoader2 } = await Promise.resolve().then(() => __toESM(require_GLTFLoader())), g = await new GLTFLoader2().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, base);
      return { scene: g.scene, animations: g.animations };
    }
    if (ext !== "fbx") throw new Error(`Use a .glb or .fbx file, not .${ext}`);
    const urls = pictures.map((f) => URL.createObjectURL(f));
    const beside = new Map(pictures.map((f, i) => [f.name.toLowerCase(), urls[i]]));
    try {
      const { FBXLoader } = await Promise.resolve().then(() => __toESM(require_FBXLoader())), m = new T8.LoadingManager();
      let busy2 = 0, idle = () => {
      };
      m.itemStart = /* @__PURE__ */ ((f) => (u) => {
        busy2++;
        f(u);
      })(m.itemStart);
      m.itemEnd = /* @__PURE__ */ ((f) => (u) => {
        busy2--;
        f(u);
        if (!busy2) idle();
      })(m.itemEnd);
      m.setURLModifier((u) => u.startsWith("blob:") || u.startsWith("data:") ? u : beside.get(u.split(/[\\/]/).pop().toLowerCase()) || base + u.split(/[\\/]/).pop());
      const scene = new FBXLoader(m).parse(data, "");
      if (busy2) await new Promise((r) => idle = r);
      const pic = async (re, not) => {
        const f = pictures.find((f2) => /^image/.test(f2.type) && re.test(f2.name) && !(not && not.test(f2.name)));
        return f && new T8.TextureLoader().loadAsync(beside.get(f.name.toLowerCase()));
      }, OTHER = /normal|rough|metal|specular|height|occlusion|_ao|emiss/i, extra = { map: await pic(/./, OTHER), normalMap: await pic(/normal/i), roughnessMap: await pic(/rough/i), metalnessMap: await pic(/metal/i) };
      if (extra.map) extra.map.colorSpace = T8.SRGBColorSpace;
      const have = (t) => t?.image ? t : null, modern = (o) => new T8.MeshStandardMaterial({ name: o.name, color: have(o.map) || extra.map ? 16777215 : o.color, map: have(o.map) || extra.map || null, normalMap: have(o.normalMap) || extra.normalMap || null, roughnessMap: extra.roughnessMap || null, metalnessMap: extra.metalnessMap || null, metalness: extra.metalnessMap ? 1 : 0, roughness: extra.roughnessMap ? 1 : 0.8, transparent: o.transparent, opacity: o.opacity, side: o.side, vertexColors: o.vertexColors });
      scene.traverse((o) => {
        if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(modern) : modern(o.material);
      });
      return { scene, animations: scene.animations || [] };
    } finally {
      urls.forEach((url) => URL.revokeObjectURL(url));
    }
  }
  function findBones(scene) {
    const got = {}, spine = [];
    scene.traverse((o) => {
      let n = o.name;
      if (!n || o.isMesh) return;
      n = n.replace(/^.*[:|]/, "").replace(/^(mixamorig\d*|DEF-?|ORG-?|CC_Base_|Bip0?\d+[ _]?|J_Bip_(C_)?|B-|Bone_?)/i, "");
      let side = "";
      for (const re of [/^(l)eft|^(r)ight/i, /(l)eft$|(r)ight$/i, /(?:^|[^a-z0-9])(?:(l)|(r))(?=[^a-z0-9]|$)/i, /^(?:(L)|(R))(?=[A-Z][a-z])/, /(?<=[a-z0-9])(?:(L)|(R))(?=\d*$)/]) {
        const s = n.match(re);
        if (s) {
          side = s[1] ? "_l" : "_r";
          n = n.replace(s[0], "");
          break;
        }
      }
      if (/twist|roll|_?end$|leaf|nub|helper|ik|pole|socket|front/i.test(n)) return;
      n = n.replace(/[^a-z0-9]/gi, "").toLowerCase();
      const f = n.match(/^(?:hand)?(thumb|index|middle|mid|ring|pinky|little|pinkie)(?:finger|proximal|intermediate|distal)?0?(\d)?$/), seg = /intermediate/.test(n) ? 2 : /distal/.test(n) ? 3 : f && +f[2] || 1;
      if (f && side) {
        const k = `${{ mid: "middle", little: "pinky", pinkie: "pinky" }[f[1]] || f[1]}_0${seg}${side}`;
        if (seg < 4) got[k] ??= o;
        return;
      }
      if (/^(spine|chest|upperchest|torso|abdomen|waist)/.test(n)) {
        spine.push(o);
        return;
      }
      n = n.replace(/\d+$/, "");
      for (const [re, k] of WORDS) if (re.test(n)) {
        const id = /pelvis|neck|head/.test(k) ? k : side && k + side;
        if (id) got[id] ??= o;
        return;
      }
    });
    if (!got.pelvis) {
      let a = got.thigh_l?.parent;
      if (a?.isBone) got.pelvis = a;
    }
    const up2 = got.neck_01 || got.head || got.clavicle_l || got.upperarm_l, line2 = [];
    for (let o = up2?.parent; o && o !== got.pelvis; o = o.parent) line2.unshift(o);
    const back = line2.filter((o) => o.isBone || spine.includes(o)), put3 = { 1: ["spine_03"], 2: ["spine_01", "spine_03"] }[back.length] || ["spine_01", "spine_02", "spine_03"];
    if (back.length) put3.forEach((k, i) => got[k] = back[Math.round(i * (back.length - 1) / Math.max(1, put3.length - 1))]);
    return got;
  }
  function settle(scene, bones, { height, turn: turn2 = 0 }) {
    const skins2 = [];
    scene.updateMatrixWorld(true);
    scene.traverse((m) => {
      if (m.isSkinnedMesh) skins2.push(m);
    });
    const bind = /* @__PURE__ */ new Map();
    for (const m of skins2) m.skeleton.bones.forEach((b, i) => {
      if (!bind.has(b)) bind.set(b, m.skeleton.boneInverses[i].clone().invert());
    });
    const first = bones?.pelvis;
    if (first && bind.has(first)) {
      const X = first.matrixWorld.clone().multiply(bind.get(first).clone().invert()), s = V6(), p = V6(), q = Q5();
      X.decompose(p, q, s);
      const e = new T8.Euler().setFromQuaternion(q), snap = (v) => Math.abs(v - Math.round(v / 90 / DEG2) * 90 * DEG2) < 0.12;
      if (snap(e.x) && snap(e.y) && snap(e.z)) scene.traverse((b) => {
        if (!bind.has(b)) return;
        M5().copy(b.parent.matrixWorld).invert().multiply(X).multiply(bind.get(b)).decompose(b.position, b.quaternion, b.scale);
        b.updateMatrixWorld(true);
      });
    }
    const wrap = new T8.Group();
    wrap.name = "model";
    wrap.add(scene);
    const at2 = (o) => o.getWorldPosition(V6());
    if (bones) {
      const x = at2(bones.upperarm_l).sub(at2(bones.upperarm_r)).normalize(), y = at2(bones.upperarm_l).add(at2(bones.upperarm_r)).sub(at2(bones.thigh_l)).sub(at2(bones.thigh_r)).normalize(), z = x.clone().cross(y).normalize();
      y.copy(z).cross(x);
      const tidy = (v) => {
        const a = v.toArray(), i = a.findIndex((n) => Math.abs(n) > 0.94);
        return i < 0 ? v : V6().setComponent(i, Math.sign(a[i]));
      };
      wrap.quaternion.setFromRotationMatrix(M5().makeBasis(tidy(x), tidy(y), tidy(z))).invert();
    }
    wrap.quaternion.premultiply(Q5().setFromAxisAngle(V6(0, 1, 0), turn2 * DEG2));
    wrap.updateMatrixWorld(true);
    const box = bounds(wrap), h = box.max.y - box.min.y, k = height ? height / h : h > 0.9 && h < 2.6 ? 1 : 1.75 / h;
    wrap.scale.setScalar(k);
    wrap.updateMatrixWorld(true);
    const b2 = bounds(wrap), c = bones?.pelvis ? at2(bones.pelvis) : b2.getCenter(V6());
    wrap.position.set(-c.x, -b2.min.y, -c.z);
    wrap.updateMatrixWorld(true);
    return wrap;
  }
  function rigOf(scene, bones, src, brought = false) {
    const rest = {};
    let order = ORDER.filter((n) => bones[n]);
    for (const n of order) {
      const p = V6(), q = Q5();
      bones[n].matrixWorld.decompose(p, q, V6());
      let up2 = PARENT[n];
      while (up2 && !bones[up2]) up2 = PARENT[up2];
      rest[n] = { p, q, parent: up2 };
    }
    if (brought) for (const s of ["_l", "_r"]) {
      const h = rest["hand" + s]?.p, e = rest["lowerarm" + s]?.p, m = rest["middle_01" + s]?.p;
      if (!h || !e || m && m.distanceTo(h) > 0.2 * h.distanceTo(e)) continue;
      for (const k of order) if (/^(thumb|index|middle|ring|pinky)/.test(k) && k.endsWith(s)) {
        delete bones[k];
        delete rest[k];
      }
      order = order.filter((k) => bones[k]);
      const l = h.distanceTo(e), F = h.clone().sub(e).normalize();
      F.z *= 0.4;
      F.normalize();
      for (const [k, z] of [["middle", 0], ["index", 0.1], ["pinky", -0.15]]) rest[`${k}_01${s}`] = { p: h.clone().addScaledVector(F, 0.45 * l).add(V6(0, 0, z * l)) };
    }
    const pose = align(rest, order, src, true), at2 = {}, turned = {}, sunk = Math.max(...["foot_l", "foot_r"].map((k) => pose[k] ? rest[k].p.y - pose[k].p.y : 0));
    for (const n of order) pose[n].p.y += sunk;
    for (const n of order) {
      const s = V6();
      bones[n].matrixWorld.decompose(V6(), Q5(), s);
      turned[n] = pose[n].d.clone().multiply(rest[n].q);
      at2[n] = M5().compose(pose[n].p, turned[n], s);
    }
    const far = (r, a, b) => r[a] && r[b] && src[a] && src[b] ? r[a].p.distanceTo(r[b].p) / src[a].p.distanceTo(src[b].p) : null, hip = pose.pelvis.p.y / src.pelvis.p.y, arm = (far(rest, "upperarm_r", "lowerarm_r") + far(rest, "lowerarm_r", "hand_r")) / 2, palm_ = far(rest, "hand_r", "middle_01_r") || arm, palm = palm_ > 0.6 * hip && palm_ < 1.7 * hip ? palm_ : hip;
    return { bones, rest, pose, at: at2, turned, order, hip, palm, size: Math.max(0.82, Math.min(2.4, (arm + palm) / 2)) };
  }
  function nose(wrap, J) {
    const X = J.neck_01.x, mid = () => {
      const H = bounds(wrap).max.y, v = V6();
      let a = 9, b = -9;
      wrap.traverse((m) => {
        if (m.isSkinnedMesh) for (let i = 0, p = m.geometry.attributes.position; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          if (v.y > 0.9 * H && v.y < 0.95 * H && Math.abs(v.x - X) < 0.08 * H) {
            a = Math.min(a, v.x);
            b = Math.max(b, v.x);
          }
        }
      });
      return (a + b) / 2;
    };
    return noseAt(wrap, J, X) || noseAt(wrap, J, mid());
  }
  function noseAt(wrap, J, X) {
    const H = bounds(wrap).max.y, c = 3e-3 * H, lo = Math.min(0.9 * H, Math.max(J.upperarm_l.y, J.upperarm_r.y) + 0.075 * H), W = 27, N2 = Math.ceil((H - lo) / c), end = Math.floor((0.948 * H - lo) / c), D = new Float32Array(W * N2).fill(-9), v = V6();
    wrap.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const p = m.geometry.attributes.position, ix = m.geometry.index, P = Array.from({ length: p.count }, (_, i) => {
        v.fromBufferAttribute(p, i);
        return [(v.x - X) / c + 13, (v.y - lo) / c, v.z];
      });
      for (let i = 0; i < (ix || p).count; i += 3) {
        const [a, b, d] = [0, 1, 2].map((k2) => P[ix ? ix.getX(i + k2) : i + k2]), x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))), x1 = Math.min(W - 1, Math.max(a[0], b[0], d[0])), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]))), y1 = Math.min(N2 - 1, Math.max(a[1], b[1], d[1])), k = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(k) < 1e-9) continue;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const s = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / k, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / k;
          if (s >= -1e-6 && t >= -1e-6 && s + t <= 1.00001) {
            const z = a[2] + s * (b[2] - a[2]) + t * (d[2] - a[2]);
            if (z > D[y * W + x]) D[y * W + x] = z;
          }
        }
      }
    });
    const out = Array.from({ length: N2 }, (_, y) => {
      if (y < 2 || y > N2 - 3) return 0;
      const z = (x) => (D[(y - 1) * W + x] + D[y * W + x] + D[(y + 1) * W + x]) / 3, l = z(6), r = z(20), m = z(13), o = m - (l + r) / 2;
      return l < -5 || r < -5 || m < -5 || Math.abs(l - r) > 0.012 * H || o > 0.035 * H ? 0 : o;
    }), most = Math.max(...out.slice(0, end));
    if (most < 6e-3 * H) return null;
    const ahead = Array.from({ length: N2 }, (_, y) => Math.max(...D.slice(y * W + 11, y * W + 16)));
    let top = 0;
    for (let y = 2; y < end; y++) if (ahead[y] > Math.max(...ahead.slice(Math.max(0, y - 22), y + 6)) - 3e-3 * H && out[y] > Math.max(6e-3 * H, most * 0.5) && out[y] >= Math.max(...out.slice(Math.max(0, y - 4), y + 5))) top = y;
    if (!top) return null;
    let tip2 = [0, 0, -9];
    for (let y = Math.max(0, top - 3); y <= Math.min(N2 - 1, top + 2); y++) for (let x = 11; x <= 15; x++) if (D[y * W + x] > tip2[2]) tip2 = [x, y, D[y * W + x]];
    let half = 0;
    for (const d of [-1, 1]) {
      let x = tip2[0];
      while (x > 3 && x < 23 && D[tip2[1] * W + x] > tip2[2] - out[top] * 0.5) x += d;
      half += Math.abs(x - tip2[0]) / 2;
    }
    return { nose: [(tip2[0] - 13) * c + X, tip2[1] * c + lo, tip2[2]], wide: Math.max(0.8, Math.min(1.5, half * 3e-3 / 85e-4)) * 0.0178 * H };
  }
  function metres(wrap) {
    wrap.updateMatrixWorld(true);
    wrap.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const { bones, boneInverses } = m.skeleton, at2 = bones.map((b, i) => b.matrixWorld.clone().multiply(boneInverses[i]));
      if (at2.some((a) => a.elements.some((e, i) => Math.abs(e - at2[0].elements[i]) > 2e-3))) return;
      m.geometry = floats(m.geometry.clone()).applyMatrix4(at2[0].multiply(m.bindMatrix));
      m.bind(new T8.Skeleton(bones, bones.map((b) => b.matrixWorld.clone().invert())), M5());
    });
    wrap.updateMatrixWorld(true);
  }
  async function prepare(people, from, o = {}) {
    const got = from.isObject3D ? { scene: from, animations: [] } : await read(from, o);
    let { scene } = got, bones = findBones(scene), skinned = false;
    scene.traverse((m) => skinned ||= m.isSkinnedMesh);
    for (const [k, n] of Object.entries(o.bones || {})) bones[k] = scene.getObjectByName(n);
    const t = { users: 0, animations: got.animations, rigged: !skinned, joints: null, skirt: null };
    if (skinned && bones.neck_01 && !bones.head) {
      bones.head = new T8.Bone();
      bones.head.name = "head";
      bones.head.position.copy(bones.neck_01.position);
      bones.neck_01.add(bones.head);
    }
    if (skinned && o.rig) {
      t.wrap = new T8.Group();
      t.wrap.name = "model";
      t.wrap.add(scene);
      t.wrap.updateMatrixWorld(true);
      bones = {};
      scene.traverse((b) => {
        if (b.isBone) bones[b.name] = b;
        if (b.isMesh) floats(b.geometry);
      });
      t.joints = known2(t.wrap, o.rig);
      if (bones.skirt_0_1) t.skirt = hung(Object.fromEntries(ORDER.filter((k) => bones[k]).map((k) => [k, { p: bones[k].getWorldPosition(V6()) }])), bones, people.bones);
    } else {
      const missing = NEED.filter((k) => !bones[k]);
      if (skinned && missing.length) throw new Error(`This skeleton has no ${missing.join(", ")}. Name them in "bones", for example { "hand_l": "Bone_17" }. Bones found: ${[...new Set(scene.getObjectsByProperty("isBone", true).map((b) => b.name))].slice(0, 60).join(", ")}`);
      t.wrap = settle(scene, skinned ? bones : null, o);
      if (skinned) metres(t.wrap);
      else throw new Error("This model has no skeleton");
    }
    t.bones = bones;
    t.eyes = nose(t.wrap, t.joints || Object.fromEntries(["neck_01", "upperarm_l", "upperarm_r"].map((k) => [k, bones[k].getWorldPosition(V6())])));
    t.tris = 0;
    t.wrap.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        t.tris += (m.geometry.index?.count || m.geometry.attributes.position.count) / 3;
      }
    });
    return t;
  }
  function copy(t) {
    const wrap = clone(t.wrap), a = [], b = [];
    t.wrap.traverse((x) => a.push(x));
    wrap.traverse((x) => b.push(x));
    return { wrap, bones: Object.fromEntries(Object.entries(t.bones).map(([k, x]) => [k, b[a.indexOf(x)]])) };
  }
  async function model(people, from, o = {}) {
    const kept = o.id && typeof from === "string" && !o.joints && people.kept, key2 = `${from} ${o.turn || 0}`;
    let t = kept && kept.get(key2);
    if (!t) {
      t = prepare(people, from, o);
      if (kept) {
        kept.set(key2, t);
        t.catch(() => kept.delete(key2));
      }
    }
    t = await t;
    const { wrap, bones } = kept ? copy(t) : t, root = new T8.Group();
    root.add(wrap);
    root.updateMatrixWorld(true);
    const u = rigOf(wrap, bones, people.bones, !t.rigged && !o.rig), still = /* @__PURE__ */ new Map();
    wrap.traverse((b) => still.set(b, b.quaternion.clone()));
    u.still = still;
    u.root = wrap.getWorldQuaternion(Q5());
    u.above = bones.pelvis.parent.matrixWorld.clone();
    u.eyes = o.drawn ? null : t.eyes && { ...t.eyes };
    u.drawn = o.drawn;
    u.hocks = o.hocks;
    grips(Object.assign(root.userData, u), people.bones);
    root.updateMatrixWorld(true);
    const p = Object.assign(new Model(people, root, { model: o.id || o.name || (from.name ?? from), name: o.name, weapon: null, gear: [], quality: o.quality || "mid10", art: "regular", ...o.weaponFit && { weaponFit: o.weaponFit }, ...o.gearFit && { gearFit: o.gearFit }, ...o.noir && { noir: o.noir } }), { from: t, tris: t.tris, joints: t.joints, twist: t.twist, skirt: t.skirt, rigged: t.rigged, own: t.animations, clips: o.clips, only: o.only, ways: o.moves });
    p.ownsSource = !kept && !from.isObject3D;
    t.users++;
    try {
      p.art(o.art || "regular");
      await drawn(p);
      await p.hold(o.weapon || null);
      for (const g of o.gear || []) await p.wear(g);
      return p;
    } catch (error) {
      p.dispose();
      throw error;
    }
  }
  function borrow({ scene, animations }, people, { clip, inPlace = true } = {}) {
    const a = clip ? animations.find((c) => c.name === clip) : [...animations].sort((x, y) => y.duration - x.duration)[0];
    if (!a) throw new Error(clip ? `No move called ${clip}. It has: ${animations.map((c) => c.name).join(", ")}` : "There is no movement in this file");
    const bones = findBones(scene), missing = NEED.filter((k) => !bones[k]);
    if (missing.length) throw new Error(`This move's skeleton has no ${missing.join(", ")}. It has: ${scene.getObjectsByProperty("isBone", true).map((b) => b.name).slice(0, 60).join(", ") || "no bones at all"}`);
    const src = people.bones, mixer = new T8.AnimationMixer(scene), above = [];
    mixer.clipAction(a).play();
    mixer.setTime(0);
    for (let o = bones.pelvis.parent; o; o = o.parent) above.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    mixer.stopAllAction();
    for (const [o, p, q, s] of above) {
      o.position.copy(p);
      o.quaternion.copy(q);
      o.scale.copy(s);
    }
    const wrap = settle(scene, bones, { height: 1.75 }), u = rigOf(wrap, bones, src), n = Math.ceil(a.duration * 30) + 1, times = [], out = {}, hip = [];
    mixer.clipAction(a).play();
    for (let i = 0; i < n; i++) {
      const t = Math.min(a.duration - 1e-4, i / 30), W = {};
      times.push(t);
      mixer.setTime(t);
      wrap.updateMatrixWorld(true);
      for (const k of ORDER) {
        if (!src[k]) continue;
        const up2 = W[PARENT[k]], l = src[PARENT[k]] ? src[PARENT[k]].q.clone().invert().multiply(src[k].q) : src[k].q.clone();
        if (k === "root" || !bones[k]) {
          W[k] = up2 ? up2.clone().multiply(l) : l;
          continue;
        }
        W[k] = bones[k].getWorldQuaternion(Q5()).multiply(u.turned[k].clone().invert()).multiply(src[k].q);
        (out[k] ??= []).push(...up2.clone().invert().multiply(W[k]).toArray());
      }
      hip.push(bones.pelvis.getWorldPosition(V6()).sub(u.rest.pelvis.p).divideScalar(u.hip).add(src.pelvis.p));
    }
    if (inPlace) {
      const d = hip.at(-1).clone().sub(hip[0]).setY(0);
      hip.forEach((p, i) => p.addScaledVector(d, -i / (n - 1)));
    }
    const down = src.root.q.clone().invert();
    return new T8.AnimationClip(a.name, a.duration, [new T8.VectorKeyframeTrack("pelvis.position", times, hip.flatMap((p) => p.applyQuaternion(down).toArray())), ...Object.entries(out).map(([k, v]) => new T8.QuaternionKeyframeTrack(`${k}.quaternion`, times, v))]);
  }
  function plain(p) {
    const out = [], P = p.people, to = (v) => Math.round(255 * clamp5(v <= 31308e-7 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055, 0, 1)), draw2 = (w, h, fn) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d"), d = x.createImageData(w, h);
      for (let i = 0; i < w * h; i++) fn(d.data, i * 4, i);
      x.putImageData(d, 0, 0);
      const t = new T8.CanvasTexture(c);
      t.flipY = false;
      t.wrapS = t.wrapT = T8.RepeatWrapping;
      return t;
    }, colour = (t) => (t.colorSpace = T8.SRGBColorSpace, t);
    for (const m of p.root.children) {
      if (!m.isSkinnedMesh) continue;
      const g = m.geometry, A = g.attributes, ix = g.index.array, sets = /* @__PURE__ */ new Map();
      for (let i = 0; i < ix.length; i += 3) {
        const v = ix[i], k = [A.kind.getX(v), A.kind.getY(v), A.kind.getZ(v), A.kind.getW(v), A.c1.getX(v), A.c1.getY(v), A.c1.getZ(v), A.c2.getX(v), A.c2.getY(v), A.c2.getZ(v)], id = k.map((n) => n.toFixed(3)).join();
        if (!sets.has(id)) sets.set(id, { k, list: [] });
        sets.get(id).list.push(ix[i], ix[i + 1], ix[i + 2]);
      }
      for (const { k: [what, rough, z, w, ...c], list } of sets.values()) {
        const name = ["skin", "parts", "cloth"][what / 100 | 0], layer = what % 100;
        const G = new T8.BufferGeometry(), used = [...new Set(list)], at_ = new Map(used.map((v, i) => [v, i]));
        for (const n of ["position", "normal", "uv", "skinIndex", "skinWeight"]) {
          const a = A[n], s2 = a.itemSize, l = new a.array.constructor(used.length * s2);
          used.forEach((v, i) => {
            for (let j = 0; j < s2; j++) l[i * s2 + j] = a.array[v * s2 + j];
          });
          G.setAttribute(n, new T8.BufferAttribute(l, s2, a.normalized));
        }
        G.setIndex(list.map((v) => at_.get(v)));
        const f = name === "cloth" && P.feel[layer], M_ = new (f?.x ? T8.MeshPhysicalMaterial : T8.MeshStandardMaterial)({ name: `${name} ${layer}`, roughness: f ? P.matt[layer] : rough, metalness: 0, side: T8.DoubleSide });
        if (name === "skin") {
          const im = m.material.map_ || (m.material.map_ = pixels(m.material.bumpMap.image)), st = pixels(P.stubble.image, im.width, im.height);
          M_.side = T8.FrontSide;
          M_.map = colour(draw2(im.width, im.height, (o, i) => {
            const s2 = st.data[i] / 255 * w;
            const own = Math.min(c[3], c[4], c[5]) > 0.999, grey = Math.pow([0.3, 0.59, 0.11].reduce((a, k, j) => a + k * Math.pow(im.data[i + j] / 255, 2.2), 0), 1.5) * 2.7;
            for (let j = 0; j < 3; j++) {
              const raw = Math.pow(im.data[i + j] / 255, 2.2), v = (own ? raw : raw * 0.22 + grey * 0.78) * z * c[j + 3];
              o[i + j] = to(v * (1 - s2) + (v * 0.3 + c[j] * 0.25) * s2);
            }
            o[i + 3] = 255;
          }));
        } else {
          const img = (name === "parts" ? P.bits : P.weave).image, n = img.width, at2 = layer * n * n * 4, D = img.data;
          if (name === "parts") {
            M_.alphaTest = 0.4;
            M_.map = colour(draw2(n, n, (o, i) => {
              const l = (0.299 * D[at2 + i] + 0.587 * D[at2 + i + 1] + 0.114 * D[at2 + i + 2]) / 255 * z, t = Math.pow(clamp5(l, 0.4, 1.45), 2.2);
              for (let j = 0; j < 3; j++) o[i + j] = to(Math.pow(D[at2 + i + j] / 255, 2.2) * (1 - c[3]) + c[j] * t * c[3]);
              o[i + 3] = Math.min(255, D[at2 + i + 3] * 1.15);
            }));
          } else {
            const r = Math.max(1, Math.round(f.z / 0.135)), near = new Float32Array(n * n * 3).fill(1);
            if (f.y >= 0) for (let i = 0; i < n * n; i++) {
              let l = 0, u = 0, v = 0;
              for (let a = 0; a < r * r; a++) {
                const k = (f.y * n * n + ((i / n | 0) * r + (a / r | 0)) % n * n + (i % n * r + a % r) % n) * 4;
                l += D[k];
                u += D[k + 2];
                v += D[k + 3];
              }
              near.set([0.55 + 0.9 * l / r / r / 255, u / r / r / 127.5 - 1, v / r / r / 127.5 - 1], i * 3);
            }
            else for (let i = 0; i < n * n; i++) near[i * 3 + 1] = near[i * 3 + 2] = 0;
            if (f.x) {
              const dull = 1 - 0.65 * T8.MathUtils.smoothstep(M_.roughness, 0.45, 0.85);
              Object.assign(M_, { sheen: 1, sheenRoughness: 0.45, specularIntensity: dull });
              M_.sheenColor.setRGB(...c.slice(0, 3).map((v) => (Math.sqrt(v) * 0.7 + 0.05) * f.x));
            }
            M_.metalness = z;
            M_.map = colour(draw2(n, n, (o, i, q) => {
              for (let j = 0; j < 3; j++) o[i + j] = to((c[j] + (c[j + 3] - c[j]) * D[at2 + i + 1] / 255) * D[at2 + i] / 255 * 1.12 * near[q * 3]);
              o[i + 3] = 255;
            }));
            M_.normalMap = draw2(n, n, (o, i, q) => {
              let x = D[at2 + i + 2] / 127.5 - 1 + near[q * 3 + 1], y = D[at2 + i + 3] / 127.5 - 1 + near[q * 3 + 2];
              const l = Math.max(1, Math.hypot(x, y) * 1.12);
              x /= l;
              y /= l;
              o[i] = 127.5 + 127.5 * x;
              o[i + 1] = 127.5 + 127.5 * y;
              o[i + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y));
              o[i + 3] = 255;
            });
            if (w) {
              M_.emissive.setRGB(c[0] * w, c[1] * w, c[2] * w);
              M_.emissiveIntensity = 1;
            }
          }
        }
        const s = new T8.SkinnedMesh(G, M_);
        s.name = M_.name;
        s.bind(m.skeleton, m.bindMatrix);
        out.push(s);
      }
    }
    return out;
  }
  function exportTree(figure, swap, clips, fx) {
    const copies = /* @__PURE__ */ new Map();
    function copy2(node) {
      const source = Object.create(node);
      source.userData = {};
      const saved = source.clone(false);
      if (node !== figure.root && !node.userData.bow) saved.userData = node.userData;
      copies.set(node, saved);
      if (!node.matrixAutoUpdate) node.matrix.decompose(saved.position, saved.quaternion, saved.scale);
      if (node === figure.held) saved.visible = true;
      for (const child of node.children) {
        if (node === figure.root && swap.length && child.isSkinnedMesh) continue;
        saved.add(copy2(child));
      }
      return saved;
    }
    const root = copy2(figure.root);
    for (const mesh of swap) root.add(copy2(mesh));
    for (const [node, saved] of copies) if (node.isSkinnedMesh) {
      saved.skeleton = node.skeleton.clone();
      saved.skeleton.bones = node.skeleton.bones.map((b) => copies.get(b));
    }
    if (figure.rider && figure.held?.userData.bow && clips.length) bakeBow(figure, root, copies, clips);
    if (fx) for (const clip of clips) fx.person(clip, figure, figure.suit(clip.name), copies);
    return root;
  }
  function bakeBow(figure, root, copies, clips) {
    const held = copies.get(figure.held), w = figure.people.weapons[figure.config.weapon];
    const parts = figure.held.userData.bow, mixer = new T8.AnimationMixer(root);
    const rider = { root, held, rider: true, bones: { hand_r: copies.get(figure.bones.hand_r) } };
    const bow = held.userData.bow = { ends: parts.ends };
    for (const key2 of ["a", "b", "arrow"]) {
      bow[key2] = copies.get(parts[key2]);
      bow[key2].name = "bow_" + key2;
    }
    strung(rider, w);
    for (const clip of clips) {
      const move = figure.about(figure.suit(clip.name));
      if (!move?.draw) continue;
      const [start, , end] = move.draw;
      bow.arrow.scale.setScalar(1);
      const times = [0, start - 1e-3, start];
      for (let t = start + 1 / 30; t < end - 1e-3; t += 1 / 30) times.push(t);
      times.push(end - 1e-3, end, clip.duration);
      const tracks = [bow.a, bow.b, bow.arrow].flatMap((node) => ["position", "quaternion", "scale"].map((prop) => ({ node, prop, values: [] })));
      mixer.clipAction(clip).play();
      for (const time of times) {
        mixer.setTime(time);
        rider.actionTime = time;
        strung(rider, w, move);
        for (const { node, prop, values } of tracks) {
          if (node === bow.arrow && prop === "scale" && !node.visible) values.push(1e-5, 1e-5, 1e-5);
          else values.push(...node[prop].toArray());
        }
      }
      mixer.stopAllAction();
      for (const { node, prop, values } of tracks) {
        const Track = prop === "quaternion" ? T8.QuaternionKeyframeTrack : T8.VectorKeyframeTrack;
        clip.tracks.push(new Track(node.name + "." + prop, times, values));
      }
      bow.arrow.visible = true;
      bow.arrow.scale.setScalar(1e-5);
    }
    delete held.userData.bow;
  }
  async function toGLB(figure, moves2 = [], { vfx = true } = {}) {
    const { GLTFExporter } = await Promise.resolve().then(() => __toESM(require_GLTFExporter()));
    const clips = [];
    for (const m of moves2) {
      const c = (await figure.fitted(figure.suit(m))).clone();
      c.name = m;
      clips.push(c);
    }
    const fx = null;
    let swap = [], root;
    try {
      try {
        figure.features();
        paint(figure.root);
        if (figure.config.look) swap = plain(figure);
        root = exportTree(figure, swap, clips, fx);
      } finally {
        figure.art();
      }
      const file = await new GLTFExporter().parseAsync(root, { binary: true, animations: clips, onlyVisible: true });
      return new Blob([file], { type: "model/gltf-binary" });
    } finally {
      fx?.dispose();
      for (const m of swap) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.normalMap?.dispose();
        m.material.dispose();
      }
    }
  }
  var T8, V6, Q5, M5, DEG2, clamp5, WORDS, NEED, Model, pixels;
  var init_import = __esm({
    "import.js"() {
      T8 = __toESM(require_three());
      init_meshopt_decoder_module();
      init_people();
      init_hands();
      init_skirt();
      init_rig();
      init_art();
      init_SkeletonUtils();
      V6 = (x = 0, y = 0, z = 0) => new T8.Vector3(x, y, z);
      Q5 = () => new T8.Quaternion();
      M5 = () => new T8.Matrix4();
      DEG2 = Math.PI / 180;
      clamp5 = (v, a, b) => Math.min(b, Math.max(a, v));
      WORDS = [[/^(hips?|pelvis|cog)$/, "pelvis"], [/^(neck)/, "neck_01"], [/^head$/, "head"], [/^(shoulder|clavicle|collar(bone)?)$/, "clavicle"], [/^(upperarm|uparm|arm|bicep)$/, "upperarm"], [/^(forearm|lowerarm|loarm|elbow)$/, "lowerarm"], [/^(hand|wrist)$/, "hand"], [/^(upleg|upperleg|thigh|legupper)$/, "thigh"], [/^(leg|calf|shin|lowerleg|knee|leglower)$/, "calf"], [/^(foot|ankle)$/, "foot"], [/^(toe|toebase|toes|ball)$/, "ball"]];
      NEED = ["pelvis", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"];
      Model = class extends Person {
        // same controls as our own people
        // clips.list: moves that came with this model, played as they are. clips.as: which of them to use for 'idle', 'walk' and so on with empty hands. only: the moves of ours it may do, for somebody who never fights
        can(name) {
          return !!this.clips?.list[name] || !!this.people.moves[name] && (!this.only || this.only.includes(name));
        }
        suit(want) {
          if (this.clips?.list[want]) return want;
          const own = this.kind === "none" && ([this.habits[want]].flat()[0] || this.clips?.as?.[want]), n = own || super.suit(want);
          return this.can(n) || !this.people.moves[n] ? n : this.clips?.as?.idle || "idle";
        }
        get habits() {
          return this.ways || {};
        }
        about(name) {
          return this.clips?.list[name] || super.about(name);
        }
        async fitted(name) {
          const m = this.clips?.list[name];
          if (!m) return super.fitted(name);
          const w = this.people.weapons[this.config.weapon], id = `${name}/${this.config.weapon}`;
          if (this.fits[id]) return this.fits[id];
          let c = (await this.people.file(this.clips.file)).animations.find((a) => a.name === name);
          if (!c) throw new Error(`No move called ${name} in ${this.clips.file}`);
          c = tail(this, c);
          if (w && m.both === this.kind) c = brace(this, c, w, m);
          else if (w && this.kind !== "bow") c = (this.people.keep ?? clear)(this, c, w, m.loop ?? true, name);
          if (w) c = this.grasp(c, w, this.people.holds[this.kind].side || "r", name);
          return this.fits[id] = c;
        }
        async hold(name) {
          return super.hold(this.only ? null : name);
        }
        fit(clip) {
          const u = this.root.userData, src = this.people.bones, names = new Map(Object.entries(u.bones).map(([k, o]) => [o, k])), n = Math.max(2, Math.ceil(clip.duration * 30) + 1), times = Float32Array.from({ length: n }, (_, i) => Math.min(clip.duration, i / 30)), read2 = {}, local = {}, W = {}, out = {}, hip = [], q = Q5(), chain = [];
          for (const t of clip.tracks) {
            const [k, what] = t.name.split(".");
            if (what === "quaternion" || t.name === "pelvis.position") read2[t.name] = t.createInterpolant(new Float32Array(what === "quaternion" ? 4 : 3));
          }
          for (const k of ORDER) if (src[k]) local[k] = src[PARENT[k]] ? src[PARENT[k]].q.clone().invert().multiply(src[k].q) : src[k].q.clone();
          const want = /* @__PURE__ */ new Set();
          for (const k of u.order) if (k !== "root") for (let o = u.bones[k]; o && o !== this.root; o = o.parent) want.add(o);
          this.root.traverse((o) => {
            if (want.has(o)) chain.push([o, names.get(o), o === this.root ? null : o.parent, u.still.get(o)]);
          });
          const lift = M5().copy(u.above).invert(), base = this.root.getWorldQuaternion(Q5()).invert();
          for (const t of times) {
            for (const k of ORDER) {
              if (!local[k]) continue;
              const r = read2[`${k}.quaternion`], l = r ? Q5().fromArray(r.evaluate(t)).normalize() : local[k], up2 = W[PARENT[k]];
              W[k] = up2 ? up2.clone().multiply(l) : l.clone();
            }
            const now = /* @__PURE__ */ new Map();
            for (const [o, k, up2, still] of chain) {
              const p = now.get(up2) || u.root;
              let w;
              if (k && k !== "root" && W[k]) {
                w = W[k].clone().multiply(q.copy(src[k].q).invert()).multiply(u.turned[k]);
                const l = p.clone().invert().multiply(w), a = out[k] ??= [], i = a.length - 4;
                if (i >= 0 && a[i] * l.x + a[i + 1] * l.y + a[i + 2] * l.z + a[i + 3] * l.w < 0) l.set(-l.x, -l.y, -l.z, -l.w);
                a.push(l.x, l.y, l.z, l.w);
              } else w = p.clone().multiply(still);
              now.set(o, w);
            }
            const P = read2["pelvis.position"], s = P ? V6().fromArray(P.evaluate(t)).applyQuaternion(src.root.q) : src.pelvis.p.clone();
            hip.push(...s.sub(src.pelvis.p).multiplyScalar(u.hip).add(u.pose.pelvis.p).applyMatrix4(lift).toArray());
          }
          const tracks = Object.entries(out).map(([k, a]) => new T8.QuaternionKeyframeTrack(`${u.bones[k].name}.quaternion`, times, a));
          tracks.push(new T8.VectorKeyframeTrack(`${u.bones.pelvis.name}.position`, times, hip));
          for (const s of "lr") {
            const r = read2[`grip_${s}.quaternion`], g = u.bones["grip_" + s];
            if (r && g) tracks.push(new T8.QuaternionKeyframeTrack(`grip_${s}.quaternion`, times, Array.from(times).flatMap((t) => q.copy(g.userData.rest).multiply(Q5().fromArray(r.evaluate(t))).toArray())));
          }
          return new T8.AnimationClip(clip.name, clip.duration, tracks);
        }
        free() {
        }
        // its shape and pictures belong to everybody who looks the same: the last one out gives them back. They stay in ordinary memory, so the next one appears at once
        dispose() {
          if (this.gone) return;
          super.dispose();
          for (const m of [this.held, ...this.worn]) m?.removeFromParent();
          if (--this.from.users) return;
          if (this.ownsSource) return disposeAssets([this.from.wrap]);
          this.from.wrap.traverse((m) => {
            if (!m.isMesh) return;
            m.geometry.dispose();
            for (const x of [m.material].flat())
              for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"]) x[k]?.dispose();
          });
        }
      };
      pixels = (im, w = im.width, h = im.height) => {
        const c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(im, 0, 0, w, h);
        return x.getImageData(0, 0, w, h);
      };
    }
  });

  // riders.js
  function moves(p) {
    const { file, list, as } = p.allClips, attack = attacks[p.kind] || "slash";
    const allowed = Object.fromEntries(Object.entries(list).filter(([id, m]) => !m.strike || id === "rear" || id === attack));
    if (attack === "fire") allowed.fire = { ...list.fire, label: p.kind === "long" ? "Fire long gun" : "Fire sidearm" };
    if (attack === "shoot") allowed.shoot = { ...list.shoot, draw: [0.38, 0.73, list.shoot.strike] };
    const aliases = { ...as, attack };
    if (attack !== "rear") {
      for (const gait of ["walk", "trot", "run"]) {
        const id = (gait === "run" ? "gallop" : gait) + "-attack";
        allowed[id] = {
          ...allowed[attack],
          gait,
          attack,
          loop: true,
          speed: list[gait].speed,
          label: list[gait].label + " + " + allowed[attack].label.toLowerCase()
        };
      }
      aliases["run-attack"] = "gallop-attack";
    }
    return { file, list: allowed, as: aliases };
  }
  async function equip(p, name) {
    const w = name && p.people.weapons[name];
    if (w?.mech) throw new Error("This weapon needs a mech mount.");
    if (name && !w) throw new Error("No weapon called " + name);
    const ticket = p.holdTicket = {};
    const item = w && await p.people.thing(name, w, p.config.quality);
    if (p.gone || ticket !== p.holdTicket) return p;
    const old = p.config.weapon, previous = p.asked, cached2 = Object.values(p.fits);
    p.held?.removeFromParent();
    p.config.weapon = name || null;
    p.held = item || null;
    p.clips = moves(p);
    p.fits = {};
    if (item) {
      const { size, at: at2 } = p.weaponFit, h = handle(item, w);
      const horizontal = ["long", "pistol", "bow"].includes(w.hold);
      const angle = horizontal ? 0 : p.suit("attack") === "thrust" ? 1.24 : 0.37;
      item.rotation.set(angle, Math.PI / 2, 0);
      item.scale.setScalar(size);
      item.position.set(-h.at[0], -h.at[1], 0).multiplyScalar(size).applyQuaternion(item.quaternion).add(V7(...at2));
      item.updateMatrix();
      p.bones[w.hold === "bow" ? "hand_l" : "hand_r"].add(item);
      if (w.string) {
        string(item, w, p.people._bow ??= bowParts());
        p.strings();
      }
      if (p.config.art !== "regular" || p.config.noir) {
        p.art();
        await drawn(item);
      }
    }
    if (p.gone || ticket !== p.holdTicket) return p;
    if (old !== p.config.weapon) {
      p.dispatchEvent({ type: "weapon", weapon: p.config.weapon });
      if (previous) {
        const [move, options] = previous;
        const next = ["slash", "thrust", "fire", "shoot"].includes(move) ? "attack" : !w && move.endsWith("-attack") ? move.slice(0, -7) : move;
        await p.play(next, { ...options, fade: 0 });
      }
    }
    for (const clip of cached2) if (clip !== p.now?.getClip()) p.mixer.uncacheClip(clip);
    return p;
  }
  function drawBow(p) {
    if (p.held?.userData.bow) strung(p, p.people.weapons[p.config.weapon], p.about(p.move));
  }
  function rifleClip(p, clip) {
    const w = p.people.weapons[p.config.weapon];
    const fore = w.fore || [w.grip[0] - 0.3, w.grip[1]];
    const support = V7(fore[0], fore[1], 0).applyMatrix4(p.held.matrix);
    const firing = clip.name === "fire", steps = firing ? 36 : 1, times = [], keys = /* @__PURE__ */ new Map();
    const push = (bone, prop, value) => {
      const id = bone + "." + prop;
      if (!keys.has(id)) keys.set(id, []);
      keys.get(id).push(...value.toArray());
    };
    for (let i = 0; i <= steps; i++) {
      const time = i * clip.duration / steps;
      times.push(time);
      const aim2 = firing ? smooth(time / 0.34) - smooth((time - 0.61) / 0.29) : 0;
      const kick = firing ? smooth((time - 0.4) / 0.055) - smooth((time - 0.455) / 0.145) : 0;
      const right = V7(-0.183, 1.99, 0.205).lerp(V7(-0.112, 2.205, 0.227), aim2);
      right.z -= kick * 0.045;
      const grip = Q6().setFromEuler(new T9.Euler(-0.47 * (1 - aim2) - 0.125 * kick, 1.13 * (1 - aim2), 0, "YXZ"));
      const left = support.clone().applyQuaternion(grip).add(right);
      for (const side of ["r", "l"]) {
        const sign = side === "r" ? -1 : 1;
        const shoulder = V7(sign * 0.19, 2.15, -0.04), fist = side === "r" ? right : left;
        const axis = fist.clone().sub(shoulder), reach2 = axis.length();
        axis.normalize();
        const bend = V7(sign * (side === "r" ? 0.82 : 0.42), -1, -0.15);
        bend.addScaledVector(axis, -bend.dot(axis)).normalize();
        const elbow = shoulder.clone().lerp(fist, 0.48).addScaledVector(bend, Math.sqrt(Math.max(1e-3, 0.299 ** 2 - (reach2 * 0.5) ** 2)));
        const upper = elbow.clone().sub(shoulder), lower = fist.clone().sub(elbow);
        const a = Q6().setFromUnitVectors(V7(sign * 0.08, -0.27, 0.035).normalize(), upper.clone().normalize());
        const b = Q6().setFromUnitVectors(V7(sign * 0.02, 0.1, 0.29).normalize(), lower.clone().normalize());
        push("arm_" + side, "quaternion", a);
        push("elbow_" + side, "position", upper.applyQuaternion(a.clone().invert()));
        push("elbow_" + side, "quaternion", a.clone().invert().multiply(b));
        push("hand_" + side, "position", lower.applyQuaternion(b.clone().invert()));
        push("hand_" + side, "quaternion", b.clone().invert().multiply(grip));
      }
    }
    const tracks = clip.tracks.filter((t) => !keys.has(t.name));
    for (const [id, values] of keys) {
      const Track = id.endsWith(".position") ? T9.VectorKeyframeTrack : T9.QuaternionKeyframeTrack;
      tracks.push(new Track(id, times, values));
    }
    return new T9.AnimationClip(clip.name, clip.duration, tracks);
  }
  function ridingClip(name, gait, attack) {
    const cycles = Math.ceil((attack.duration - 1e-3) / gait.duration);
    const tracks = attack.tracks.filter((t) => /^(arm_|elbow_|hand_|chest\.|rider_head\.|string\.|nock\.)/.test(t.name));
    for (const track of gait.tracks) {
      if (/^(arm_|elbow_|hand_|chest\.)/.test(track.name) || tracks.some((t) => t.name === track.name)) continue;
      const times = [], values = [], stride = track.getValueSize();
      for (let i = 0; i < cycles; i++) {
        for (let k = 0; k < track.times.length; k++) {
          const time = i * gait.duration + track.times[k];
          if (times.length && time <= times.at(-1) + 1e-5) continue;
          times.push(time);
          values.push(...track.values.subarray(k * stride, (k + 1) * stride));
        }
      }
      tracks.push(new track.constructor(track.name, times, values, track.getInterpolation()));
    }
    return new T9.AnimationClip(name, cycles * gait.duration, tracks);
  }
  function seatedClip(p, clip, mount) {
    if (!mount || clip.name === "mount" || clip.name === "dismount") return clip;
    const tracks = [...clip.tracks], names = new Set(tracks.map((t) => t.name));
    for (const t of mount.tracks) {
      if (names.has(t.name) || !/^(seat|hip_|knee_|ankle_|arm_|elbow_|hand_|chest|rider_head)/.test(t.name)) continue;
      const [id, prop] = t.name.split(".");
      const joint = p.from.scene.getObjectByName(id);
      tracks.push(new t.constructor(t.name, [0], joint[prop].toArray()));
    }
    return new T9.AnimationClip(clip.name, clip.duration, tracks);
  }
  var T9, V7, Q6, attacks, smooth;
  var init_riders = __esm({
    "riders.js"() {
      T9 = __toESM(require_three());
      init_grasp();
      init_hands();
      init_art();
      V7 = (...a) => new T9.Vector3(...a);
      Q6 = () => new T9.Quaternion();
      attacks = { long: "fire", pistol: "fire", bow: "shoot", spear: "thrust", mage: "thrust", none: "rear" };
      smooth = (t) => {
        t = Math.min(1, Math.max(0, t));
        return t * t * (3 - 2 * t);
      };
    }
  });

  // beasts.js
  var beasts_exports = {};
  __export(beasts_exports, {
    beast: () => beast
  });
  async function beast(people, file, o) {
    const kept = people.kept, url = "beast " + file;
    if (!kept.has(url)) {
      const p2 = people.file(file).then(({ scene }) => {
        let tris = 0;
        scene.traverse((m) => {
          if (m.isMesh) {
            m.castShadow = m.receiveShadow = true;
            m.frustumCulled = false;
            tris += m.geometry.index.count / 3;
          }
        });
        return { scene, tris, users: 0 };
      });
      kept.set(url, p2);
      p2.catch(() => kept.delete(url));
    }
    const from = await kept.get(url);
    from.users++;
    const root = new T10.Group(), bones = {};
    root.add(clone(from.scene));
    root.traverse((b) => {
      if (b.isBone) bones[b.name] = b;
    });
    root.userData.bones = bones;
    if (o.beast === "prehistoric" || o.mech) {
      root.userData.pen = Math.max(1, o.height / 1.8);
      if (!o.mech) root.traverse((m) => {
        if (m.material?.map) m.material.map.userData.fineInk = true;
      });
    } else root.userData.drawn = "comic";
    const p = Object.assign(new Beast(people, root, { model: o.id || o.name || file, name: o.name, weapon: null, ...o.weaponFit && { weaponFit: o.weaponFit }, gear: [], quality: o.quality, art: "regular", ...o.noir && { noir: o.noir } }), { from, tris: from.tris, beast: o.beast, mech: o.mech, rider: !!o.rider, allClips: o.clips, clips: o.clips, only: o.only || [], tall: o.height, mouth: bones.mouth_tip || bones.mouth_upper_tip });
    if (o.height < 1.2) root.userData.pen = Math.max(0.25, o.height / 1.3);
    try {
      if (p.mech) {
        p.modules = [];
        const stock = p.mech.slots.map((slot) => slot.weapon);
        if (o.weapon === null) stock.fill(null);
        else if (o.weapon !== void 0) stock[0] = o.weapon;
        await p.setLoadout(o.loadout === void 0 ? stock : o.loadout);
      } else if (p.rider) await p.hold(o.weapon === void 0 ? people.models[o.id]?.weapon : o.weapon);
      p.art(o.art || "regular");
      await drawn(p);
      return p;
    } catch (error) {
      p.dispose();
      throw error;
    }
  }
  var T10, MAPS, HEAD2, Beast;
  var init_beasts = __esm({
    "beasts.js"() {
      T10 = __toESM(require_three());
      init_SkeletonUtils();
      init_riders();
      init_people();
      init_art();
      MAPS = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"];
      HEAD2 = { fox: 1.18, dragon: 1.12, horse: 1.1, prehistoric: 1.22, mech: 1.17 };
      Beast = class extends Person {
        suit(want) {
          const { list, as } = this.clips;
          return list[want] ? want : as[want] || "idle";
        }
        about(name) {
          return this.clips.list[name];
        }
        get attacks() {
          return Object.keys(this.clips.list).filter((k) => this.clips.list[k].strike !== void 0);
        }
        play(want, options = {}) {
          if (this.rider && (want === "mount" || this.move === "dismount")) options = { fade: 0, ...options };
          return super.play(want, options);
        }
        async fitted(name) {
          if (this.fits[name]) return this.fits[name];
          const fits = this.fits, { animations } = await this.people.file(this.clips.file);
          const combo = this.about(name);
          let clip = animations.find((a) => a.name === name);
          if (combo?.gait) {
            const gait = animations.find((a) => a.name === combo.gait);
            clip = ridingClip(name, gait, await this.fitted(combo.attack));
          } else if (this.rider && this.kind === "long") {
            clip = rifleClip(this, clip);
          }
          return fits[name] = this.rider ? seatedClip(this, clip, animations.find((a) => a.name === "mount")) : clip;
        }
        strings() {
          if (this.rider) drawBow(this);
        }
        art(style = this.config.art) {
          paint(this.root, style, this.config.noir);
          this.bones.head.scale.setScalar(style === "toon" || style === "mainstreet" ? HEAD2[this.beast] ?? 1 : 1);
          this.config.art = style;
          return this;
        }
        emitStrike() {
          if (!this.mech || this.about(this.move).how !== "shoot" || this.move === "fire") return super.emitStrike();
          for (const [index, module] of this.modules.entries()) {
            if (module) this.dispatchEvent(this.strike(index));
          }
        }
        strike(index = this.modules?.findIndex(Boolean) ?? 0) {
          this.updateWorldMatrix(true, true);
          const m = this.about(this.move);
          const n = Math.max(0, [m.strike].flat().filter((t) => t <= this.now.time + 0.02).length - 1);
          const weapon = this.mech && m.how === "shoot" ? this.config.loadout[index] : this.rider && this.move !== "rear" ? this.config.weapon : null;
          const held = this.mech ? this.modules[index] : this.held;
          const w = this.people.weapons[weapon], dir = new T10.Vector3(0, 0, 1).transformDirection(this.matrixWorld);
          let at2;
          if (w && held && this.kind !== "bow") {
            at2 = new T10.Vector3().fromArray(w.tip ??= tip(held, w)).applyMatrix4(held.matrixWorld);
            if (m.how === "shoot") dir.set(this.mech ? 0 : -1, 0, this.mech ? 1 : 0).transformDirection(held.matrixWorld);
          } else at2 = (this.bones[[m.from].flat()[n]] || this.mouth).getWorldPosition(new T10.Vector3());
          return {
            type: "strike",
            person: this,
            move: this.move,
            how: m.how,
            weapon,
            at: at2,
            dir,
            ...this.mech && weapon && { hardpoint: index },
            shot: m.shot ? { ...this.people.holds.none.shot, ...m.shot, ...w?.shot } : null
          };
        }
        async hold(name, index) {
          if (!this.mech) return this.rider ? equip(this, name) : this;
          const ids = [...this.pendingLoadout || this.config.loadout];
          if (index === void 0 && !name) ids.fill(null);
          else {
            index ??= 0;
            if (!Number.isInteger(index) || !this.mech.slots[index]) throw new Error("Unknown hardpoint");
            ids[index] = name || null;
          }
          return this.setLoadout(ids);
        }
        async setLoadout(ids) {
          const slots = this.mech?.slots;
          if (!slots || !Array.isArray(ids) || ids.length !== slots.length)
            throw new Error("Provide one weapon or null per hardpoint.");
          const requested = [...ids];
          for (const name of requested) {
            if (name !== null && (typeof name !== "string" || !this.people.weapons[name]?.mech))
              throw new Error("Unknown mech weapon " + name);
          }
          this.pendingLoadout = requested;
          try {
            const next = await Promise.all(requested.map((name, i) => {
              if (!name) return null;
              if (this.config.loadout?.[i] === name) return this.modules[i];
              return this.people.thing(name, this.people.weapons[name], this.config.quality);
            }));
            if (this.gone || requested !== this.pendingLoadout) return this;
            for (const [i, item] of next.entries()) {
              if (this.modules[i] === item) continue;
              this.modules[i]?.removeFromParent();
              if (item) {
                item.scale.setScalar(slots[i].scale);
                item.name = slots[i].bone + "_" + requested[i];
                this.bones[slots[i].bone].add(item);
              }
            }
            this.moduleTris = 0;
            for (const item of next) item?.traverse((o) => {
              if (o.isMesh) this.moduleTris += (o.geometry.index || o.geometry.attributes.position).count / 3;
            });
            this.modules = next;
            this.held = next[0];
            this.config.loadout = requested;
            this.config.weapon = requested[0];
            const { list, as, file } = this.allClips;
            const armed = next.some(Boolean);
            this.clips = next[0] ? this.allClips : {
              file,
              list: Object.fromEntries(Object.entries(list).filter(([k, m]) => m.how !== "shoot" || armed && k !== "fire")),
              as: { ...as, attack: armed ? "volley" : "bash" }
            };
            if (this.move && !this.clips.list[this.move]) await this.play("idle", { fade: 0 });
            if (this.config.art !== "regular" || this.config.noir) {
              this.art();
              await drawn(this.root);
            }
            this.dispatchEvent({ type: "weapon", weapon: this.config.weapon });
            return this;
          } finally {
            if (this.pendingLoadout === requested) this.pendingLoadout = null;
          }
        }
        async wear() {
          return this;
        }
        free() {
        }
        // its shape and pictures belong to every animal like it: the last one out gives them back
        dispose() {
          if (this.gone) return;
          for (const item of this.modules || [this.held]) item?.removeFromParent();
          const m = [];
          this.root.traverse((o) => o.isMesh && m.push(o));
          super.dispose();
          const f = this.from;
          if (!--f.users) for (const o of m) {
            o.geometry.dispose();
            for (const x of [o.material].flat()) for (const k of MAPS) x[k]?.dispose();
          }
        }
      };
    }
  });

  // people.js
  function edges(g) {
    if (g.userData.edge) return g.userData.edge;
    const p = g.attributes.position, ix = g.index, N2 = p.count, ids = /* @__PURE__ */ new Map(), who = new Uint32Array(N2), P = [], sides = /* @__PURE__ */ new Map(), q = (v) => Math.round(v * 2e4) + 65536;
    for (let i = 0; i < N2; i++) {
      const at2 = [p.getX(i), p.getY(i), p.getZ(i)], k = (q(at2[0]) * 131072 + q(at2[1])) * 131072 + q(at2[2]);
      let id = ids.get(k);
      if (id === void 0) {
        ids.set(k, id = ids.size);
        P.push(at2);
      }
      who[i] = id;
    }
    const tri = Uint32Array.from({ length: ix.count }, (_, i) => who[ix.getX(i)]);
    for (let i = 0; i < tri.length; i++) {
      const a = tri[i], b = tri[i % 3 === 2 ? i - 2 : i + 1], k = a < b ? a * N2 + b : b * N2 + a;
      sides.set(k, (sides.get(k) || 0) + 1);
    }
    const ends = /* @__PURE__ */ new Map(), far = new Float32Array(P.length).fill(1);
    for (const [k, n] of sides) if (n === 1) for (const [a, b] of [[k % N2, k / N2 | 0], [k / N2 | 0, k % N2]]) {
      far[a] = 0;
      ends.has(a) ? ends.get(a).push(b) : ends.set(a, [b]);
    }
    for (let i = 0; i < tri.length; i++) for (const j of [1, 2]) {
      const v = tri[i], a = tri[i - i % 3 + (i + j) % 3];
      if (!far[v] || far[a]) continue;
      const V9 = P[v], A = P[a];
      for (const b of ends.get(a)) {
        const B = P[b], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e = [V9[0] - A[0], V9[1] - A[1], V9[2] - A[2]], t = clamp6((d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1), 0, 1);
        far[v] = Math.min(far[v], Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) / 0.06);
      }
    }
    return g.userData.edge = Uint16Array.from(who, (w) => far[w] * 65535);
  }
  function sewn(m, hat) {
    const g = m.geometry;
    if (g.userData.sewn) return g.userData.sewn;
    const p = g.attributes.position, N2 = p.count, out = new Int16Array(N2 * 4), lie = new Int16Array(N2 * 4), done = g.userData.sewn = [out, lie], end = edges(g), S = m.skeleton, J = {};
    S.bones.forEach((b, i) => J[b.name] = V8().setFromMatrixPosition(S.boneInverses[i].clone().invert()).toArray());
    for (let i = 0; i < N2; i++) {
      out[i * 4] = 32767;
      out[i * 4 + 3] = end[i] / 65535 * 32767;
    }
    const limb = S.bones.map((b) => /^(hand|lowerarm|upperarm|thumb|index|middle|ring|pinky)/.test(b.name) ? 1 : /^(thigh|calf|foot|ball)/.test(b.name) ? 2 : /^(head|neck)/.test(b.name) ? 3 : 0), si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    if (hat || max.y - min.y < 0.09 || !J.thigh_l || !J.upperarm_l) return done;
    const hip = J.thigh_l, knee = J.calf_l[1], ankle = J.foot_l[1], arm = J.upperarm_l, waist = J.spine_01[1] + 0.05, fork = hip[1] - 0.07, mid = (y) => y > hip[1] ? hip[2] + (arm[2] - hip[2]) * clamp6((y - hip[1]) / (arm[1] - hip[1]), 0, 1) : y > knee ? J.calf_l[2] + (hip[2] - J.calf_l[2]) * (y - knee) / (hip[1] - knee) : J.foot_l[2] + (J.calf_l[2] - J.foot_l[2]) * clamp6((y - ankle) / (knee - ankle), 0, 1);
    let skirt = false;
    for (let i = 0; i < g.index.count && !skirt; i += 3) {
      const t = [0, 1, 2].map((j) => g.index.getX(i + j)), x = t.map((v) => p.getX(v));
      skirt = Math.min(...x) < 0 && Math.max(...x) > 0 && t.every((v) => p.getY(v) < hip[1] - 0.15 && Math.abs(g.attributes.normal.getX(v)) < 0.5);
    }
    const breaks = !skirt && min.y < ankle + 0.07, legs = !skirt && min.y < fork - 0.06;
    let cape = skirt && max.y > arm[1] - 0.1;
    for (let i = 0; i < N2 && cape; i++) cape = Math.abs(p.getY(i) - waist) > 0.1 || p.getZ(i) < mid(p.getY(i));
    done.push(cape);
    for (let i = 0; i < N2; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = Math.abs(x), part = [0, 0, 0, 0];
      for (let j = 0; j < 4; j++) part[limb[si.getComponent(i, j)]] += sw.getComponent(i, j);
      const on = part.indexOf(Math.max(...part));
      let sew = 9, bunch = 0.2, hang = 0, room = 1;
      const put3 = (a, b, down, times) => {
        const l = Math.hypot(a, b) || 1;
        room = clamp6((l - 0.03) / 0.05, 0, 1);
        lie.set([a / l * 32767, b / l * 32767, clamp6(down / 2, -1, 1) * 32767, times / 8 * 32767], i * 4);
      }, seam = (d) => {
        sew = Math.sign(sew * d || 1) * Math.min(Math.abs(sew), Math.abs(d));
      };
      const pit = Math.hypot(X - arm[0] + 0.01, y - arm[1] + 0.08, z - arm[2]);
      if (cape) {
        put3(z - mid(y), x, hip[1] - y, 3);
        hang = 0.2 + 0.8 * (max.y - y) / (max.y - min.y);
        bunch = 0;
      } else if (on === 1) {
        const s = x > 0 ? "l" : "r", A = J["upperarm_" + s], B = J["lowerarm_" + s], C = J["hand_" + s], P = [x, y, z], dir = (a, b) => {
          const d3 = b.map((v, j) => v - a[j]), l = Math.hypot(...d3);
          return [d3.map((v) => v / l), l];
        }, at2 = (o2, d3) => P.reduce((t2, v, j) => t2 + (v - o2[j]) * d3[j], 0), [d1, l1] = dir(A, B), [d2, l2] = dir(B, C), low = at2(B, d2) > 0, o = low ? B : A, d = low ? d2 : d1, t = at2(o, d), q = P.map((v, j) => v - o[j] - d[j] * t), r = Math.hypot(...q) || 1e-6, dn = [0, -1, 0].map((v, j) => v + d[1] * d[j]), n = Math.hypot(...dn), along2 = low ? t : t - l1, under3 = (q[0] * dn[0] + q[1] * dn[1] + q[2] * dn[2]) / n;
        put3(under3, (q[0] * (d[1] * dn[2] - d[2] * dn[1]) + q[1] * (d[2] * dn[0] - d[0] * dn[2]) + q[2] * (d[0] * dn[1] - d[1] * dn[0])) / n, low ? l1 + t : t, 1);
        seam(under3 - 0.35 * r);
        if (!low) seam(X - A[0] * Math.sign(A[0]) - 4e-3);
        bunch += bump(along2, 0.075) * (0.45 + 0.55 * clamp6(q[2] / r, 0, 1)) + 0.55 * bump(along2 - l2 + 0.02, 0.06) + 0.6 * bump(pit, 0.09);
        hang = 0.22 * (1 - bump(along2, 0.1));
      } else if (on !== 3) {
        seam(z - mid(y));
        const low = on === 2 || y < waist, leg = !skirt && y < fork, k = J[x > 0 ? "calf_l" : "calf_r"][0], h = J[x > 0 ? "thigh_l" : "thigh_r"][0];
        put3(z - mid(y), x - (leg ? k + (h - k) * clamp6((y - knee) / (fork - knee), 0, 1) : 0), hip[1] - y, leg ? 1 : skirt && y < waist ? 3 : 2);
        if (y > arm[1] - 0.19 && X > arm[0] * 0.6) seam(X - arm[0] - 4e-3);
        if (legs && y < waist + 0.03 && y > fork - 0.04) seam(x);
        if (legs && low && z > mid(y) && y < waist + 0.03 && y > waist - 0.16) seam(X - hip[0] * 0.7 - (waist - y) * 0.5);
        if (skirt && y < waist) {
          hang = (waist - y) / (waist - knee) * 0.85 + 0.15;
          bunch = 0.06;
        } else if (low) {
          bunch += bump(y - knee, 0.09) * (z < mid(y) ? 0.85 : 0.5) + 0.75 * bump(Math.hypot(X - 0.03, y - fork, (z - mid(y) - 0.05) * 0.6), 0.11) + (breaks ? 0.75 * (1 - ramp(min.y, min.y + 0.17, y)) : 0);
          hang = 0.12;
        } else {
          bunch += 0.5 * bump(y - waist - 0.02, 0.08) * (0.4 + 0.6 * ramp(0.06, 0.13, X)) + 0.6 * bump(pit, 0.1);
          hang = 0.3 * (1 - ramp(waist, arm[1] - 0.05, y));
        }
      }
      out[i * 4] = clamp6(sew / 0.06, -1, 1) * 32767;
      out[i * 4 + 1] = on === 3 ? 0 : clamp6(bunch, 0, 1) * room * 32767;
      out[i * 4 + 2] = clamp6(hang, 0, 1) * room * 32767;
    }
    return done;
  }
  function under2(pos, nor, soft, ends, legs, boots) {
    const n = pos.length / 3, R = 0.03, cells2 = /* @__PURE__ */ new Map(), of = new Uint8Array(n), out = new Float32Array(n).fill(1), c = (i, j) => Math.floor(pos[i * 3 + j] / R) + 512, key2 = (a, b, c2) => (a * 1024 + b) * 1024 + c2;
    for (let i = 0, m = 0; i < n; i++) {
      while (i >= ends[m]) m++;
      of[i] = m;
      const k = key2(c(i, 0), c(i, 1), c(i, 2)), l = cells2.get(k);
      if (l) l.push(i);
      else cells2.set(k, [i]);
    }
    const round = (pos2, i, [knee, foot]) => {
      const t = clamp6((pos2[i * 3 + 1] - foot.y) / (knee.y - foot.y), 0, 1), x = pos2[i * 3] - foot.x - (knee.x - foot.x) * t, z = pos2[i * 3 + 2] - foot.z - (knee.z - foot.z) * t;
      return [Math.floor((Math.atan2(z, x) / Math.PI + 1) * 3.999), Math.hypot(x, z)];
    }, shafts = [];
    const shaft = (pos2, from, end, m) => {
      for (const leg of legs) {
        const far = Array(8).fill(0);
        let top = 0;
        for (let i = from; i < end; i++) {
          const y = pos2[i * 3 + 1];
          if (y < leg[1].y + 0.06 || y > leg[0].y + 0.04 || pos2[i * 3] * leg[0].x < 0) continue;
          const [a, r] = round(pos2, i, leg);
          if (r > 0.14) continue;
          far[a] = Math.max(far[a], r);
          top = Math.max(top, y);
        }
        if (far.every(Boolean)) shafts.push({ m, leg, far, top });
      }
    };
    ends.forEach((end, m) => shaft(pos, m && ends[m - 1], end, m));
    if (boots) shaft(boots, 0, boots.length / 3, -1);
    for (let i = 0; i < n; i++) {
      const mine = soft[of[i]];
      if (!mine) continue;
      for (const q of shafts) if (q.m !== of[i]) {
        const [a, r] = round(pos, i, q.leg);
        if (r < q.far[a] + 0.012 && pos[i * 3] * q.leg[0].x > 0) out[i] = Math.min(out[i], clamp6((pos[i * 3 + 1] - q.top - 0.02) / 0.08, 0, 1));
      }
      const x = c(i, 0), y = c(i, 1), z = c(i, 2);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const u of cells2.get(key2(x + a, y + b, z + e)) || []) {
        const his = soft[of[u]] / mine;
        if (of[u] === of[i] || his >= out[i]) continue;
        let d = 0, up2 = 0;
        for (let j = 0; j < 3; j++) {
          const v = pos[u * 3 + j] - pos[i * 3 + j];
          d += v * v;
          up2 += v * nor[i * 3 + j];
        }
        if (d < R * R && up2 > -2e-3) out[i] = his;
      }
    }
    return out;
  }
  function dressed(mat, uniforms, creases) {
    mat.defines = { ...mat.defines, FEEL: uniforms.feel.value.length, CREASES: creases.toFixed(1), FOLDS: (creases + 1).toFixed(1), DRAPES: (creases + 2).toFixed(1) };
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 c1, c2; attribute vec4 kind; attribute vec4 work, lie; varying vec4 vWork, vLie;\n#if defined(FEEL) && !defined(HEM)\nprecision highp sampler2DArray; uniform sampler2DArray weave; uniform vec4 feel[FEEL];\n#endif\n varying vec3 vC1, vC2; varying vec4 vKind; varying vec2 vU; varying float vWhat;").replace("#include <begin_vertex>", `#include <begin_vertex>
vC1 = c1; vC2 = c2; vWhat = floor(kind.x / ${SHEET}.); vWork = work; vLie = lie; vKind = vec4(kind.x - vWhat * ${SHEET}., kind.yzw); vU = uv;
#if defined(FEEL) && !defined(HEM)
if (vWhat > 1.5) {
#ifdef USE_SKINNING
 vWork.y += .9 * smoothstep(.12, 1., max(length(boneMatX[0].xyz - boneMatY[0].xyz), length(boneMatX[1].xyz - boneMatY[1].xyz))) * min(1., 3. * min(skinWeight.x, skinWeight.y)) * min(1., work.y * 6.); // cloth gathers where a joint bends
#endif
 float times = floor(lie.w * 8. + .5); if (times > .5) { vec2 at = vec2(atan(lie.y, lie.x) / 6.2832 * times, lie.z * 4.), much = clamp(vWork.yz, 0., 1.) * min(1., feel[int(vKind.x + .5)].w * 1.8); transformed += objectNormal * (textureLod(weave, vec3(at, FOLDS), 3.).g * much.x * .009 + textureLod(weave, vec3(at, DRAPES), 3.).g * much.y * (times > 2.5 ? .026 : .008)); } }
#endif
`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
#ifndef WHAT
#define WHAT
varying float vWhat;
#endif
precision highp sampler2DArray; varying vec3 vC1, vC2; varying vec4 vKind; varying vec2 vU; varying vec4 vWork, vLie; uniform sampler2D tone, stub; uniform sampler2DArray bits, weave;
#ifndef BODY
#define BODY true
#endif
#ifndef HEM
#define REAL
#define USE_SHEEN
uniform vec4 feel[FEEL]; uniform float matt[FEEL]; vec3 sheenColor = vec3(0.); float sheenRoughness = .45; vec4 cloth_ = vec4(0., -1., 0., 0.), fold_ = vec4(1., 0., .5, .5), drape_ = vec4(1., 0., .5, .5), thread = vec4(.5); vec3 seam = vec3(0.); vec2 much = vec2(0.), rx = vec2(0.), ry = vec2(0.);
#endif`).replace("#include <clipping_planes_fragment>", "if (BODY && vWhat < .5 && !gl_FrontFacing) discard;\n#include <clipping_planes_fragment>").replace("#include <map_fragment>", `vec4 w;
  if (vWhat < .5) { vec2 at = vU; w = texture2D(tone, at); float st = texture2D(stub, at).r * vKind.w; float own = step(.999, min(vC2.r, min(vC2.g, vC2.b))); diffuseColor.rgb = mix(mix(w.rgb, vec3(pow(dot(w.rgb, vec3(.3, .59, .11)), 1.5) * 2.7), .78), w.rgb, own) * vKind.z * vC2; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .3 + vC1 * .25, st); }
  else if (vWhat < 1.5) { w = texture(bits, vec3(vU, floor(vKind.x + .5))); vec3 lin = pow(w.rgb, vec3(2.2)); float lum = dot(w.rgb, vec3(.299, .587, .114)) * vKind.z; diffuseColor = vec4(mix(lin, vC1 * pow(clamp(lum, .4, 1.45), 2.2), vC2.x), min(1., w.a * 1.15)); }
  else { w = texture(weave, vec3(vU, floor(vKind.x + .5))); diffuseColor.rgb = mix(vC1, vC2, w.g) * w.r * 1.12;
#ifdef REAL
    cloth_ = feel[int(vKind.x + .5)]; vec2 metres = vU * cloth_.z; float times = floor(vLie.w * 8. + .5), rr = max(dot(vLie.xy, vLie.xy), .01); much = clamp(vWork.yz, 0., 1.) * min(1., cloth_.w * 1.8) * (1. - smoothstep(.02, .3, abs(vLie.w * 8. - times))); rx = vec2((vLie.x * dFdx(vLie.y) - vLie.y * dFdx(vLie.x)) / rr / 6.2832 * times, dFdx(vLie.z) * 4.); ry = vec2((vLie.x * dFdy(vLie.y) - vLie.y * dFdy(vLie.x)) / rr / 6.2832 * times, dFdy(vLie.z) * 4.); vec2 round_ = vec2(atan(vLie.y, vLie.x) / 6.2832 * times, vLie.z * 4.); if (much.x > .02) fold_ = textureGrad(weave, vec3(round_, FOLDS), rx, ry); if (much.y > .02) drape_ = textureGrad(weave, vec3(round_, DRAPES), rx, ry); vec2 mx = dFdx(metres), my = dFdy(metres); float near = max(dot(mx, mx), dot(my, my)); /* from further off than a pixel for every 5 mm there is no thread or hem to see */ if (cloth_.y >= 0. && near < 1e-4) { thread = textureGrad(weave, vec3(metres / .135, cloth_.y), mx / .135, my / .135); ${HEM} } diffuseColor.rgb *= mix(1., fold_.r * fold_.r, much.x) * mix(1., drape_.r * drape_.r, much.y) * (.55 + .9 * thread.r); sheenColor = (sqrt(diffuseColor.rgb) * .7 + .05) * cloth_.x;
#endif
  }`).replace("#include <alphatest_fragment>", "if (vWhat > .5 && vWhat < 1.5) {\n#include <alphatest_fragment>\n}").replace("#include <normal_fragment_maps>", "if (vWhat < .5) {\n#include <normal_fragment_maps>\n} else if (vWhat > 1.5) { vec2 slope = w.ba * 2. - 1.;\n#ifdef REAL\n slope += thread.ba * 2. - 1. + seam.xy; slope /= max(1., length(slope) * 1.12);\n#endif\n normal = bend(dFdx(vU), dFdy(vU), slope, normal, faceDirection);\n#ifdef REAL\n if (much.x + much.y > .02) { vec2 lean = ((fold_.ba * 2. - 1.) * much.x + (drape_.ba * 2. - 1.) * much.y) * vec2(1., -1.); normal = bend(rx, ry, lean * 1.35 / max(1., length(lean) * 1.45), normal, faceDirection); }\n#endif\n }").replace("#include <roughnessmap_fragment>", "float roughnessFactor = vKind.y;\n#ifdef REAL\nif (vWhat > 1.5) roughnessFactor = matt[int(vKind.x + .5)] * mix(1., thread.g * 2., step(0., cloth_.y));\n#endif").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vWhat > 1.5 ? vKind.z : 0.;").replace("#include <emissivemap_fragment>", "if (vWhat > 1.5) totalEmissiveRadiance += diffuseColor.rgb * vKind.w;").replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef REAL\nif (cloth_.x > 0.) { float dull = mix(1., .35, smoothstep(.45, .85, matt[int(vKind.x + .5)])); material.specularColor *= dull; material.specularF90 = dull; material.specularColorBlended = material.specularColor; }\n#endif").replace("void main() {", NORMAL + "\nvoid main() {");
    };
    mat.customProgramCacheKey = () => "person";
    return mat;
  }
  function cells(sheets, across, count, size, pick) {
    const c = new OffscreenCanvas(size, size), x = c.getContext("2d", { willReadFrequently: true }), out = new Uint8Array(size * size * 4 * count), cell = sheets[0].width / across;
    for (let i = 0; i < count; i++) {
      const d = sheets.map((s) => {
        x.clearRect(0, 0, size, size);
        x.drawImage(s, i % across * cell, (i / across | 0) * cell, cell, cell, 0, 0, size, size);
        return x.getImageData(0, 0, size, size).data;
      });
      for (let y = 0; y < size; y++) {
        const dst = (i * size + size - 1 - y) * size * 4, src = y * size * 4;
        if (!pick) out.set(d[0].subarray(src, src + size * 4), dst);
        else for (let k = 0; k < size * 4; k += 4) pick(out, dst + k, d, src + k);
      }
    }
    const t = new T11.DataArrayTexture(out, size, size, count);
    t.wrapS = t.wrapT = T11.RepeatWrapping;
    t.minFilter = T11.LinearMipmapLinearFilter;
    t.magFilter = T11.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }
  function align(rest, order, src, flat2) {
    const pose = {};
    for (const n of order) {
      const r = rest[n], pr = rest[r.parent] && pose[r.parent], d = pr ? pr.d.clone() : Q7(), nx = NEXT[n], s = src[n], p = pr ? r.p.clone().sub(rest[r.parent].p).applyQuaternion(pr.d).add(pr.p) : r.p.clone();
      if (nx && rest[nx] && s && src[nx]) {
        const a = rest[nx].p.clone().sub(r.p), b = src[nx].p.clone().sub(s.p), h = n.match(/^hand_([lr])$/);
        if (h && rest[`pinky_01_${h[1]}`] && rest[`index_01_${h[1]}`]) {
          const k = `pinky_01_${h[1]}`, j = `index_01_${h[1]}`;
          d.copy(frame2(b, src[j].p.clone().sub(src[k].p))).multiply(frame2(a, rest[j].p.clone().sub(rest[k].p)).invert());
        } else if (n === "pelvis" || /^spine|^neck|^clavicle/.test(n)) d.identity();
        else if (flat2 && /^foot/.test(n)) {
          a.y = b.y = 0;
          d.identity();
          if (a.length() > 1e-4) d.setFromUnitVectors(a.normalize(), b.normalize());
        } else d.premultiply(Q7().setFromUnitVectors(a.clone().applyQuaternion(d).normalize(), b.normalize()));
      }
      pose[n] = { p, d };
    }
    return pose;
  }
  function grips(u, src) {
    for (const s of "lr") {
      const n = "hand_" + s, b = u.bones[n];
      if (!b) continue;
      const F = src["middle_01_" + s].p.clone().sub(src[n].p).normalize(), U = src["index_01_" + s].p.clone().sub(src["pinky_01_" + s].p);
      U.addScaledVector(F, -U.dot(F)).normalize();
      const P = U.clone().cross(F).multiplyScalar(s === "l" ? -1 : 1), g = new T11.Object3D();
      g.name = "grip_" + s;
      M6().copy(u.at[n]).invert().multiply(M6().compose(u.pose[n].p.clone().addScaledVector(F, 0.085 * (u.palm || u.hip)).addScaledVector(P, 0.03 * (u.palm || u.hip)), src[n].q, V8().set(1, 1, 1))).decompose(g.position, g.quaternion, g.scale);
      g.userData = { F, U, back: src[n].q.clone().invert(), rest: g.quaternion.clone(), k: u.palm || u.hip };
      b.add(g);
      u.bones["grip_" + s] = g;
    }
    return u;
  }
  function neckline(m, up2) {
    const kept = m.userData.neckline ??= {}, k = up2 ? "above" : "below";
    if (!kept[k]) {
      const g = m.geometry, p = g.attributes.position, y = V8().setFromMatrixPosition(m.skeleton.boneInverses[m.skeleton.bones.findIndex((b) => key(b.name) === "neck_01")].clone().invert()).y, ix = g.index.array, at2 = /* @__PURE__ */ new Map(), index = [], G = kept[k] = new T11.BufferGeometry();
      for (let i = 0; i < ix.length; i += 3) {
        const t = [ix[i], ix[i + 1], ix[i + 2]];
        if (t.some((v) => p.getY(v) > y === up2)) for (const v of t) {
          if (!at2.has(v)) at2.set(v, at2.size);
          index.push(at2.get(v));
        }
      }
      const V_ = [...at2.keys()], pick = (a) => {
        const n = a.itemSize, out = new Float32Array(V_.length * n);
        V_.forEach((v, i) => {
          for (let j = 0; j < n; j++) out[i * n + j] = a.getComponent(v, j);
        });
        return new T11.BufferAttribute(out, n);
      };
      for (const [n, a] of Object.entries(g.attributes)) G.setAttribute(n, pick(a));
      for (const [n, L] of Object.entries(g.morphAttributes)) G.morphAttributes[n] = L.map(pick);
      G.setIndex(index);
    }
    return Object.create(m, { geometry: { value: kept[k] } });
  }
  function skeleton(S, src, joints, wide2) {
    const rest = {}, order = S.bones.map((b) => key(b.name)), s1 = V8(), bones = {}, root = new T11.Group();
    S.bones.forEach((b, i) => {
      const p = V8(), q = Q7(), j = joints[b.name], o = wide2 < 0 ? 0 : 3, k = Math.abs(wide2) / 1e3;
      S.boneInverses[i].clone().invert().decompose(p, q, s1);
      if (j) p.add(V8().set(j[o] * k, j[o + 1] * k, j[o + 2] * k));
      rest[key(b.name)] = { p, q, parent: b.parent && key(b.parent.name) };
    });
    const pose = align(rest, order, src);
    const list = order.map((n) => {
      const b = new T11.Bone();
      b.name = n;
      bones[n] = b;
      b.userData.w = M6().compose(pose[n].p, src[n] ? src[n].q : rest[n].q, V8().set(1, 1, 1));
      return b;
    });
    for (const n of order) {
      const b = bones[n], par = bones[rest[n].parent];
      (par ? par.userData.w.clone().invert().multiply(b.userData.w) : b.userData.w.clone()).decompose(b.position, b.quaternion, b.scale);
      (par || root).add(b);
    }
    const inverse = order.map((n) => bones[n].userData.w.clone().invert().multiply(M6().makeTranslation(...pose[n].p)).multiply(M6().makeRotationFromQuaternion(pose[n].d)).multiply(M6().makeTranslation(...rest[n].p.clone().negate())));
    root.userData = grips({ bones, hip: pose.pelvis.p.y / src.pelvis.p.y, rest, pose, at: Object.fromEntries(order.map((n) => [n, bones[n].userData.w])) }, src);
    return { root, skeleton: new T11.Skeleton(list, inverse) };
  }
  async function jsonFile(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + " returned HTTP " + r.status);
    return r.json();
  }
  function cached(cache, key2, load) {
    if (!cache.has(key2)) {
      const promise = load();
      cache.set(key2, promise);
      promise.catch(() => {
        if (cache.get(key2) === promise) cache.delete(key2);
      });
    }
    return cache.get(key2);
  }
  async function equip2(person, options) {
    try {
      person.art(options.art);
      await person.hold(options.weapon);
      for (const g of options.gear) await person.wear(g);
      return person;
    } catch (error) {
      person.dispose();
      throw error;
    }
  }
  function brim(p, [w, h, d, cy, cz]) {
    const x = p[0] / w, z = (p[2] - cz) / d, r = Math.hypot(x, z), k = r > 1.1 ? (1.1 + (r - 1.1) * 0.55) / r : 1;
    return [x * k * w, p[1], z * k * d + cz];
  }
  function tip(thing, w) {
    const to = thing.matrixWorld.clone().invert(), P = [], gun = w.hold === "pistol" || w.hold === "long", a = w.mech ? "z" : gun ? "x" : "y";
    thing.traverse((m) => {
      if (m.isMesh) {
        const k = to.clone().multiply(m.matrixWorld), p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) P.push(V8().fromBufferAttribute(p, i).applyMatrix4(k));
      }
    });
    const n = P.map((p) => gun && !w.mech ? -p[a] : p[a]), far = n.reduce((x, y) => Math.max(x, y)), long = far - n.reduce((x, y) => Math.min(x, y));
    return new T11.Box3().setFromPoints(P.filter((_, i) => n[i] > far - long * 0.03)).getCenter(V8()).toArray();
  }
  function goods(g, tint = "#6a4a30") {
    if (!made2.has(g)) {
      const p = [], c = [], k = new T11.Color();
      for (const f of g.f) {
        let col = f[0];
        col = String(col).replace("*", "");
        k.set(col === "T" ? tint : col);
        for (let i = 1; i < f.length; i++) {
          const v = f[i] * 3;
          p.push(g.v[v] / 1e3, g.v[v + 1] / 1e3, g.v[v + 2] / 1e3);
          c.push(k.r, k.g, k.b);
        }
      }
      const G = new T11.BufferGeometry();
      G.setAttribute("position", new T11.Float32BufferAttribute(p, 3));
      G.setAttribute("color", new T11.Float32BufferAttribute(c, 3));
      G.computeVertexNormals();
      made2.set(g, G);
    }
    const m = new T11.Mesh(made2.get(g), steel);
    m.castShadow = true;
    return m;
  }
  var T11, import_GLTFLoader, import_shots, cartoon, import_mainstreet, import_mainstreet_monsters, V8, Q7, M6, clamp6, rgb, DYED, dyed, HAIR, LEVELS, detailed, finest, random, hash, best, NORMAL, SHEET, HEM, bump, ramp, image, NEXT, PARENT, frame2, key, real, KINDS, APART, People, Person, steel, made2;
  var init_people = __esm({
    "people.js"() {
      T11 = __toESM(require_three());
      import_GLTFLoader = __toESM(require_GLTFLoader());
      init_meshopt_decoder_module();
      init_BufferGeometryUtils();
      init_art();
      init_faces();
      init_wear();
      init_hands();
      init_grasp();
      init_skirt();
      import_shots = __toESM(require_LOOKS_includes_true());
      cartoon = __toESM(require_given_mainstreet());
      import_mainstreet = __toESM(require_given());
      import_mainstreet_monsters = __toESM(require__());
      V8 = () => new T11.Vector3();
      Q7 = () => new T11.Quaternion();
      M6 = () => new T11.Matrix4();
      clamp6 = (v, a, b) => Math.max(a, Math.min(b, v));
      rgb = (h) => new T11.Color("#" + h).toArray();
      DYED = /^(awning|brocade|check|cotton|dots|flower|hawaii|hoops|knit|linen|pinstripe|plaid|quilt|satin|sprig|stripe|tiedye|tweed|waves|wool)$/;
      dyed = (cloth, hex2, dye) => {
        const c = new T11.Color("#" + hex2);
        if (dye && DYED.test(cloth)) {
          const h = c.getHSL({});
          c.setHSL((h.h + dye[0] + 1) % 1, h.s, Math.min(0.92, h.l * dye[1]));
        }
        return c.toArray();
      };
      HAIR = { black: "1c1613", brown: "3f2a1b", light: "6b4a2e", blond: "a98654", red: "7c3a1c", grey: "8d8780", white: "c9c4bc", pink: "d0508c" };
      LEVELS = ["low", "mid", "mid10", "high"];
      detailed = (q) => LEVELS.indexOf(q) > 1;
      finest = (thing, q) => {
        let i = LEVELS.indexOf(q);
        if (thing?.tris) while (i > 0 && !(LEVELS[i] in thing.tris)) i--;
        return LEVELS[i] ?? q;
      };
      random = (seed) => () => {
        seed = seed + 1831565813 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
      hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
        return random(h)();
      };
      best = (ids, key2) => ids.reduce((a, id) => {
        const s = hash(`${key2} ${id}`);
        return s > a[0] ? [s, id] : a;
      }, [-1])[1];
      NORMAL = `vec3 bend(vec2 s, vec2 t, vec2 m, vec3 n, float faceDirection){ vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec3 x = cross(n, a), y = cross(b, n), u = y * s.x + x * t.x, v = y * s.y + x * t.y; float d = max(dot(u, u), dot(v, v)), k = d == 0. ? 0. : faceDirection * inversesqrt(d); return normalize(u * (m.x * k) + v * (m.y * k) + n * sqrt(max(0., 1. - dot(m, m)))); }`;
      SHEET = 100;
      HEM = `{ float far = vWork.w * .06, size = max(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))), x = dFdx(vWork.w), y = dFdy(vWork.w); vec2 g = vec2(x * my.y - y * mx.y, y * mx.x - x * my.x); float l = length(g); if (l > 1e-12 && size < .006) { g /= l; float wide = max(.0011, size * .7), fade = 1. - smoothstep(.0025, .006, size), fold = exp(-pow((far - .013) / wide, 2.)) * .0011 / wide, sew = exp(-pow((far - .0095) / max(.0006, size * .6), 2.)) * smoothstep(.2, .3, abs(fract(dot(metres, vec2(-g.y, g.x)) / .0045) - .5)) * (1. - smoothstep(.0008, .0022, size)); seam = vec3(g * -fold * .7, 1.) * fade; diffuseColor.rgb *= 1. - .38 * fold * fade; diffuseColor.rgb = mix(diffuseColor.rgb, sqrt(diffuseColor.rgb) * .8 + .04, sew * .55); }
  x = dFdx(vWork.x); y = dFdy(vWork.x); g = vec2(x * my.y - y * mx.y, y * mx.x - x * my.x) / (mx.x * my.y - mx.y * my.x); l = length(g) * .06; far = vWork.x * .06; if (l > .3 && l < 1.9 && abs(vWork.x) < .5 && vWork.w > .1) { g = normalize(g); float wide = max(.0014, size * .75), line = exp(-far * far / (wide * wide)) * .0014 / wide, lap = exp(-pow((far - .0035) / .0028, 2.)), near_ = 1. - smoothstep(.002, .005, size), run = dot(metres, vec2(-g.y, g.x)), pucker = sin(run * 330. + 5. * sin(run * 61.)) * exp(-far * far / 1.7e-4) * .16 * near_, sew = exp(-pow((far - .006) / max(.0006, size * .6), 2.)) * smoothstep(.2, .3, abs(fract(run / .0042) - .5)) * (1. - smoothstep(.0008, .0022, size)); seam.xy += (g * (lap * .35 - line * .9 * sign(far + 1e-5)) + vec2(-g.y, g.x) * pucker) * near_; diffuseColor.rgb *= 1. - .62 * line; diffuseColor.rgb = mix(diffuseColor.rgb, sqrt(diffuseColor.rgb) * .8 + .04, sew * .4); } }`;
      bump = (d, r) => Math.exp(-d * d / (r * r));
      ramp = (a, b, v) => {
        v = clamp6((v - a) / (b - a), 0, 1);
        return v * v * (3 - 2 * v);
      };
      image = async (url) => {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`Missing file: ${url}`);
        return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
      };
      NEXT = { pelvis: "spine_01", spine_01: "spine_02", spine_02: "spine_03", spine_03: "neck_01", neck_01: "head", foot_l: "ball_l", foot_r: "ball_r" };
      for (const s of "lr") {
        Object.assign(NEXT, { [`clavicle_${s}`]: `upperarm_${s}`, [`upperarm_${s}`]: `lowerarm_${s}`, [`lowerarm_${s}`]: `hand_${s}`, [`hand_${s}`]: `middle_01_${s}`, [`thigh_${s}`]: `calf_${s}`, [`calf_${s}`]: `foot_${s}` });
        for (const f of ["index", "middle", "ring", "pinky", "thumb"]) for (const i of [1, 2]) NEXT[`${f}_0${i}_${s}`] = `${f}_0${i + 1}_${s}`;
      }
      PARENT = { pelvis: "root", head: "neck_01" };
      for (const [a, b] of Object.entries(NEXT)) if (!/^hand/.test(a)) PARENT[b] = a;
      for (const s of "lr") {
        PARENT[`clavicle_${s}`] = "spine_03";
        PARENT[`thigh_${s}`] = "pelvis";
        for (const f of ["index", "middle", "ring", "pinky", "thumb"]) PARENT[`${f}_01_${s}`] = `hand_${s}`;
      }
      frame2 = (a, b) => {
        const x = a.clone().normalize(), z = x.clone().cross(b).normalize(), y = z.clone().cross(x);
        return Q7().setFromRotationMatrix(M6().makeBasis(x, y, z));
      };
      key = (n) => n === "Root" ? "root" : n;
      real = (base, f) => /^([a-z][a-z\d+.-]*:|\/)/i.test(f) ? f : base + f;
      KINDS = ["weapons", "gear", "looks", "outfits", "models", "moves", "kits"];
      APART = ["heroes", "monsters", "mainstreet"];
      People = class _People {
        _building = 0;
        _users = 0;
        _equipment = /* @__PURE__ */ new Set();
        _goods = /* @__PURE__ */ new Map();
        _open() {
          if (this._closing) throw new Error("People library disposed. Load a new library before creating characters.");
        }
        // Final shutdown, after the characters, loose equipment and shots using
        // this library have left the scene. Other People instances stay usable.
        async dispose() {
          if (this._closing) return this._closing;
          if (this._users || this._building) throw new Error("Finish spawning and dispose all characters before disposing People");
          this._closing = this._release();
          return this._closing;
        }
        async _release() {
          await this.loadingOutfits?.catch(() => {
          });
          const assets = [...Object.values(this.richly || {}), this.weave, this.bits, this.stubble, ...this._goods.values(), ...Object.values(this._bow || {})];
          for (const cache of [this.files, this.skins, this.kept, ...this._equipment]) {
            assets.push(...cache.values());
            cache.clear();
          }
          this.clips.clear();
          this._equipment.clear();
          for (const weapon of this._goods.keys()) made2.delete(weapon);
          this._goods.clear();
          this.rich = this.richly = this.weave = this.bits = this.stubble = this.loadingOutfits = this._bow = this._steel = null;
          await releaseAssets(assets);
        }
        async _build(make) {
          this._open();
          this._building++;
          try {
            return await make();
          } finally {
            this._building--;
          }
        }
        static async load(renderer, base = "./", { texture = 512, lazyTextures = false } = {}) {
          base = new URL(base.replace(/[^/]$/, "$&/"), document.baseURI).href;
          const p = new _People(), json = (f) => jsonFile(base + f);
          p.base = base;
          p.files = /* @__PURE__ */ new Map();
          p.kept = /* @__PURE__ */ new Map();
          p.skins = /* @__PURE__ */ new Map();
          p.clips = /* @__PURE__ */ new Map();
          p.gltf = new import_GLTFLoader.GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
          p.half = texture < 512;
          let parts, cloth, rest, lib;
          [p.looks, p.weapons, parts, cloth, rest, lib] = await Promise.all([json("people/people.json"), json("weapons.json"), json("skin/parts.json"), json("cloth/sheet.json"), json("moves/rest.json"), json("moves/moves.json")]);
          Object.assign(p, { moves: lib.moves, holds: lib.holds, gear: {}, kits: {}, models: {}, plugins: [] });
          p.full = cloth.full !== false;
          p.parts = parts.parts;
          p.cloth = cloth.cloth;
          Object.values(p.cloth).forEach((k, i) => k.layer = i);
          const laid = Object.keys(p.cloth).length, detail = cloth.detail || [], at2 = (n) => detail.includes(n) ? laid + detail.indexOf(n) : -1;
          p.feel = Object.values(p.cloth).map((k) => new T11.Vector4(k.sheen || 0, at2("close_" + k.thread), k.size, at2("creases") < 0 ? 0 : k.crease || 0));
          p.creases = Math.max(0, at2("creases"));
          p.matt = Object.values(p.cloth).map((k) => k.matt ?? k.rough);
          p.bones = {};
          for (const [n, [a, b]] of Object.entries(rest)) if (NEXT[n] || /^(root|head|ball_[lr]|.*_03_[lr])$/.test(n)) p.bones[n] = { p: V8().fromArray(a), q: Q7().fromArray(b) };
          p.atlas = { texture, clothAcross: cloth.across, layers: laid + detail.length, partsAcross: parts.across, parts: Object.keys(p.parts).length };
          p.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 8);
          if (!lazyTextures) await p.outfits();
          return p;
        }
        // Models and animals do not use the shared outfit textures. Main Street does.
        outfits() {
          this._open();
          return this.loadingOutfits ??= this.prepareOutfits().catch((error) => {
            this.loadingOutfits = null;
            throw error;
          });
        }
        async prepareOutfits() {
          Object.assign(this, await this.paint(256, ".half.webp"));
        }
        fine() {
          return this.rich ??= this.paint(512, ".webp").then((r) => this.richly = r, (e) => {
            this.rich = null;
            throw e;
          });
        }
        async paint(texture, end) {
          this._open();
          const { clothAcross, layers, partsAcross, parts } = this.atlas;
          const images = await Promise.allSettled(["cloth/cloth", "cloth/cloth_n", "skin/parts", "skin/stubble"].map((f) => image(this.base + f + end)));
          const [a, b, c, stub] = images.map((r) => r.value);
          try {
            const failed = images.find((r) => r.status === "rejected");
            if (failed) throw failed.reason;
            const weave = cells([a, b], clothAcross, layers, texture, (o, i, [s, n], j) => {
              o[i] = s[j];
              o[i + 1] = s[j + 1];
              o[i + 2] = n[j];
              o[i + 3] = n[j + 1];
            });
            const bits = cells([c], partsAcross, parts, texture);
            weave.anisotropy = bits.anisotropy = this.anisotropy;
            const stubble = this.picture(stub);
            stubble.colorSpace = T11.NoColorSpace;
            return { weave, bits, stubble };
          } finally {
            a?.close();
            b?.close();
            c?.close();
            if (images.some((r) => r.status === "rejected")) stub?.close();
          }
        }
        picture(im) {
          const t = new T11.Texture(im);
          t.flipY = false;
          t.colorSpace = T11.SRGBColorSpace;
          t.anisotropy = this.anisotropy;
          t.needsUpdate = true;
          return t;
        }
        skin(name, full) {
          this._open();
          return cached(this.skins, name + (full ? " full" : ""), () => Promise.all([image(`${this.base}skin/${name}${full ? "" : ".half"}.webp`), full ? this.fine() : this]).then(([im, from]) => {
            const map = this.picture(im), [weave, bits, tone, stub] = [from.weave, from.bits, map, from.stubble].map((value) => ({ value }));
            return dressed(new T11.MeshStandardMaterial({ name: "skin:" + name, side: T11.DoubleSide, bumpMap: map, bumpScale: 0.6, alphaTest: 0.4, alphaToCoverage: true, blending: T11.CustomBlending, blendSrc: T11.OneFactor, blendDst: T11.ZeroFactor, blendSrcAlpha: T11.OneFactor, blendDstAlpha: T11.OneFactor }), { weave, bits, tone, stub, feel: { value: this.feel }, matt: { value: this.matt } }, this.creases);
          }));
        }
        drawn(k, draw2, quality) {
          this._open();
          const size = { high: 1024, mid10: 768, mid: 512, low: 384 }[quality];
          k = size + k;
          let m = this.skins.get(k);
          if (m) {
            m.userData.users++;
            return m;
          }
          const map = this.picture(draw2(size)), from = detailed(quality) && this.richly || this;
          m = dressed(new T11.MeshStandardMaterial({ name: "skin:drawn", side: T11.DoubleSide, bumpMap: map, alphaTest: 0.4, alphaToCoverage: true, blending: T11.CustomBlending, blendSrc: T11.OneFactor, blendDst: T11.ZeroFactor, blendSrcAlpha: T11.OneFactor, blendDstAlpha: T11.OneFactor }), { weave: { value: from.weave }, bits: { value: from.bits }, tone: { value: map }, stub: { value: from.stubble }, feel: { value: this.feel }, matt: { value: this.matt } }, this.creases);
          m.userData.users = 1;
          m.userData.leave = () => {
            if (--m.userData.users) return;
            this.skins.delete(k);
            map.dispose();
            m.dispose();
          };
          this.skins.set(k, m);
          return m;
        }
        // drawn once for everybody who looks the same, and thrown away when the last of them leaves
        file(url) {
          this._open();
          url = real(this.base, url);
          return cached(this.files, url, () => this.gltf.loadAsync(url));
        }
        piece(id, l, quality) {
          return this.file(`${l.base || ""}people/${l.from || id}.${quality}.glb`);
        }
        async clip(name) {
          this._open();
          const m = this.moves[name];
          if (!m) throw new Error(`No move called ${name}`);
          return cached(this.clips, name, async () => {
            const url = real(this.base, m.file);
            let c;
            if (m.file.endsWith(".json")) c = T11.AnimationClip.parse(await jsonFile(url));
            else if (m.foreign) {
              const I = await Promise.resolve().then(() => (init_import(), import_exports));
              c = I.borrow(await I.read(url), this, m);
            } else c = (await this.gltf.loadAsync(url)).animations[0];
            c.name = name;
            return c;
          });
        }
        suit(move, hold2, weapon) {
          const h = this.holds[hold2] || this.holds.none;
          return move === "attack" ? this.attacks(weapon)[0] : h[move] || this.holds.none[move] || move;
        }
        // 'idle', 'walk', 'run' and 'attack' depend on what is in the hand
        attacks(weapon) {
          const w = this.weapons[weapon];
          return w?.attacks || this.holds[w?.hold || "none"].attacks;
        }
        // the moves that suit a weapon, best first
        shot(move, weapon) {
          const m = this.moves[move] || {}, w = this.weapons[weapon];
          return m.how ? { ...this.holds[w?.hold || "none"].shot, ...m.shot, ...w?.shot } : null;
        }
        // what flies off when this move is made with this weapon. Null: a blow
        async plugin(from) {
          this._open();
          const base = typeof from === "string" ? real(this.base, from).replace(/\/?(plugin\.json)?$/, "/") : real(this.base, from.base || ""), P = typeof from === "string" ? await fetch(base + "plugin.json").then((r) => {
            if (!r.ok) throw new Error(`No plugin at ${base}plugin.json`);
            return r.json();
          }) : from, bad = (k, id, why) => {
            throw new Error(`Plugin ${P.name || base}: ${k} "${id}" ${why}`);
          };
          for (const k of Object.keys(P)) if (!KINDS.includes(k) && !["name", "author", "licence", "about", "base"].includes(k)) throw new Error(`Plugin ${P.name || base}: "${k}" is not something a plugin can add. Use ${KINDS.join(", ")}`);
          const looks = P.looks ? typeof P.looks === "string" ? await jsonFile(base + P.looks) : P.looks : {}, added = {}, put3 = (k, into, id, v) => {
            into[id] = { ...v, plugin: P.name || base };
            (added[k] ??= []).push(id);
          };
          this._open();
          const fields = ["gear", "weapons", "moves", "looks", "models", "kits"];
          const next = Object.fromEntries(fields.map((k) => [k, { ...this[k] }]));
          for (const [id, w] of Object.entries(P.weapons || {})) {
            if (!w.v && !/\.(glb|gltf|fbx)$/i.test(w.file || "")) bad("weapon", id, 'needs a "file" ending in .glb or .fbx');
            if (!this.holds[w.hold]) bad("weapon", id, `needs "hold": one of ${Object.keys(this.holds).filter((h) => h !== "none").join(", ")}`);
            put3("weapons", next.weapons, id, { ...w, file: w.file && real(base, w.file) });
          }
          for (const [id, g] of Object.entries(P.gear || {})) {
            if (!/\.(glb|gltf|fbx)$/i.test(g.file || "")) bad("gear", id, 'needs a "file" ending in .glb or .fbx');
            if (g.on ? !PLACES[g.on] : !this.bones[g.bone]) bad("gear", id, `needs "on", one of ${Object.keys(PLACES).join(", ")}, or "bone": for example head, spine_03, pelvis, lowerarm_l`);
            put3("gear", next.gear, id, { ...g, file: real(base, g.file) });
          }
          for (const [id, m] of Object.entries(P.moves || {})) {
            if (!/\.(glb|gltf|fbx|json)$/i.test(m.file || "")) bad("move", id, 'needs a "file" ending in .fbx, .glb or .json');
            put3("moves", next.moves, id, { label: id, foreign: !m.file.endsWith(".json"), ...m, file: real(base, m.file) });
          }
          for (const [id, m] of Object.entries(P.models || {})) {
            if (!/\.(glb|gltf|fbx)$/i.test(m.file || "")) bad("model", id, 'needs a "file" ending in .glb or .fbx');
            put3("models", next.models, id, { name: id, ...m, file: real(base, m.file), ...m.clips && { clips: { ...m.clips, file: real(base, m.clips.file) } } });
          }
          for (const [id, l] of Object.entries(looks)) put3("looks", next.looks, id, { ...l, base });
          for (const [id, o] of Object.entries(P.outfits || {})) {
            const l = next.looks[o.from];
            if (!l) bad("outfit", id, `needs "from": the name of an existing look`);
            put3("outfits", next.looks, id, { ...l, ...o, from: l.from || o.from, base: l.base, colours: { ...l.colours, ...o.colours } });
          }
          for (const [id, w] of Object.entries(P.weapons || {})) {
            const odd = w.attacks?.find?.((a) => !next.moves[a]);
            if (w.attacks && (!w.attacks.length || odd)) bad("weapon", id, odd ? `has an attack called "${odd}", and there is no such move` : 'needs at least one move in "attacks"');
            if (w.shot?.look && !import_shots.LOOKS.includes(w.shot.look)) bad("weapon", id, `needs "look" in its "shot" to be one of ${import_shots.LOOKS.join(", ")}`);
          }
          for (const [id, k] of Object.entries(P.kits || {})) {
            for (const [s, from2] of Object.entries({ body: { ...next.models, ...next.looks }, hat: next.gear, addon: next.gear, weapon: next.weapons })) {
              const odd = k[s]?.find?.((i) => !from2[i]);
              if (!k[s]?.length || odd) bad("kit", id, odd ? `lists the ${s} "${odd}", and there is no such thing` : `needs a list called "${s}"`);
            }
            put3("kits", next.kits, id, k);
          }
          for (const [id, m] of Object.entries(P.models || {})) {
            const odd = [m.moves?.attack || []].flat().find((a) => !next.moves[a] && !m.clips?.list?.[a]);
            if (odd) bad("model", id, `has an attack called "${odd}", and there is no such move`);
          }
          for (const k of fields) Object.assign(this[k], next[k]);
          for (const id of added.moves || []) this.clips.delete(id);
          const done = { name: P.name || base, author: P.author, licence: P.licence, added };
          this.plugins.push(done);
          return done;
        }
        model(file, o = {}) {
          return this._build(() => this._model(file, o));
        }
        async _model(file, o) {
          const m = this.models[file], quality = finest(m, o.quality || "mid10");
          if (o.loadout !== void 0 && !m?.mech) throw new Error("A hardpoint loadout requires a mech.");
          if (!LEVELS.includes(quality)) throw new Error(`quality must be one of ${LEVELS.join(", ")}`);
          const from = m ? m.file.replace("{detail}", quality) : file, all = { ...m, ...o, quality, id: file };
          return m?.beast ? (await Promise.resolve().then(() => (init_beasts(), beasts_exports))).beast(this, from, all) : (await Promise.resolve().then(() => (init_import(), import_exports))).model(this, from, all);
        }
        // {detail} in a plugin's file name: it comes in all four levels
        kit(name, { seed = 1, n = 0, body, hat, addon, weapon, ...rest } = {}) {
          const k = this.kits[name];
          if (!k) throw new Error(`No kit called ${name}. There ${Object.keys(this.kits).length ? "is " + Object.keys(this.kits).join(", ") : "are none: a plugin brings them"}`);
          const deal = (s, own) => {
            if (own !== void 0) return own;
            const l = k[s], round = Math.floor(n / l.length);
            return [...l].sort((a, b) => hash(`${seed} ${s} ${round} ${a}`) - hash(`${seed} ${s} ${round} ${b}`))[n % l.length];
          };
          const who = deal("body", body);
          return { ...this.models[who] ? { model: who } : { look: who }, gear: [deal("hat", hat), deal("addon", addon)].filter(Boolean), weapon: deal("weapon", weapon), seed, ...rest };
        }
        // A fresh, serializable view of the current catalog, including plugins.
        // "art" is the default style, not every style a character can be drawn in.
        list({ kind = "character", query = "", tag, era, role, sex, art, group, hold: hold2, on } = {}) {
          this._open();
          const sources = { look: this.looks, model: this.models, animal: this.models, weapon: this.weapons, gear: this.gear, move: this.moves, kit: this.kits };
          const characters = ["look", "model", "animal"];
          const kinds = kind === "character" ? characters : kind === "all" ? Object.keys(sources) : [kind];
          const words = query.toLowerCase().split(/[\s_-]+/).filter(Boolean);
          const result = [];
          for (const type of kinds) {
            if (!Object.hasOwn(sources, type)) throw new Error("Unknown catalog kind: " + type);
            for (const [id, item] of Object.entries(sources[type])) {
              if (type === "model" && item.beast || type === "animal" && !item.beast) continue;
              const row = { kind: type, id, name: item.name || item.label || id, tags: [item.tags ?? []].flat() };
              for (const key2 of ["era", "role", "sex", "group", "hold", "on", "plugin", "beast"])
                if (typeof item[key2] === "string") row[key2] = item[key2];
              if (characters.includes(type)) {
                row.art = item.art || "regular";
                row.config = type === "look" ? { look: id } : { model: id };
                if ((type === "model" || item.rider || item.mech) && item.weapon) row.config.weapon = item.weapon;
              }
              if (tag && !row.tags.includes(tag)) continue;
              if (era && row.era !== era || role && row.role !== role || sex && row.sex !== sex || art && row.art !== art || group && row.group !== group || hold2 && row.hold !== hold2 || on && row.on !== on) continue;
              if (words.length) {
                const text = [id, row.name, row.kind, row.era, row.role, row.group, row.hold, row.on, row.art, row.beast, ...row.tags].join(" ").toLowerCase();
                if (!words.every((word) => text.includes(word))) continue;
              }
              result.push(row);
            }
          }
          return result;
        }
        // Shared clips without a target. With one, also fit its exact moves in
        // sequence because fitting temporarily poses bones on that character.
        async preload(moves2, target) {
          this._open();
          if (!Array.isArray(moves2) || moves2.some((m) => typeof m !== "string" || !m || m in Object.prototype))
            throw new Error("Expected an array of move names");
          if (target && (target.people !== this || target.gone)) throw new Error("Expected a live character from this library");
          const names = /* @__PURE__ */ new Set();
          for (const move of moves2) {
            const name = target ? target.suit(move) : this.suit(move, "none", null);
            const own = target?.clips?.list[move] || target?.clips?.as?.[move] || target?.habits[move];
            if (!name || !(target ? target.about(name) : this.moves[name]) || target?.only && !own && !target.only.includes(move))
              throw new Error("Unavailable move: " + move);
            names.add(name);
          }
          if (!target) await Promise.all([...names].map((name) => this.clip(name)));
          else {
            const weapon = target.config.weapon;
            for (const name of names) {
              if (target.gone || target.config.weapon !== weapon) throw new Error("Character changed during preload");
              if (!await target.fitted(name)) throw new Error("Missing clip: " + name);
            }
            if (target.gone || target.config.weapon !== weapon) throw new Error("Character changed during preload");
          }
          return [...names];
        }
        spawn(want = {}) {
          return want.model ? this.model(want.model, want) : this.person(want);
        }
        // one call for either kind
        // Fills in whatever you leave out. The same words and seed give the same person, unless an outfit added later wins them. To keep somebody for good, in a saved game for example, save person.config and spawn that
        choose({ look, era, role, sex, seed = 1, ...rest } = {}) {
          for (const key2 of Object.keys(rest)) if (rest[key2] === void 0) delete rest[key2];
          if (rest.art === "mainstreet" && !look) era ??= "mainstreet";
          const r = (k) => hash(`${seed} ${k}`);
          let ids = look ? [look] : Object.keys(this.looks).filter((i) => {
            const l2 = this.looks[i];
            return (!era || l2.era === era) && (!role || l2.role === role) && (!sex || l2.sex === sex);
          });
          if (!ids.length || !this.looks[ids[0]]) throw new Error(`Nobody matches ${JSON.stringify({ look, era, role, sex })}`);
          const usual = ids.filter((i) => !APART.includes(this.looks[i].era));
          if (!era && !look && usual.length) ids = usual;
          if (!role && !look) {
            const folk = ids.filter((i) => this.looks[i].role !== "monster");
            if (folk.length) ids = folk;
          }
          const id = best(ids, `${seed} look`), l = this.looks[id], vary = look && !rest.vary ? 0 : 1;
          const build = clamp6(l.build + vary * (r("build") - 0.5) * 0.7, -1, 1), tall = (l.size || 1) * (1 + vary * (r("tall") - 0.5) * 0.09), others = vary && l.face ? Object.keys(this.looks).filter((i) => {
            const h = this.looks[i];
            return h.face && h.sex === l.sex && !h.hat === !l.hat && !h.from && h.era === l.era;
          }) : [], head = others.length && r("swap") < 0.7 ? best(others, `${seed} head`) : id;
          const o = { look: id, build, tall, head, haircol: this.looks[head].haircol, weapon: l.weapon, gear: l.gear || [], colours: { ...l.colours }, hat: true, quality: "mid10", art: l.art || "regular", seed, ...l.weaponFit && { weaponFit: l.weaponFit }, ...l.gearFit && { gearFit: l.gearFit }, ...rest };
          if (o.gear.some((g) => this.gear[g]?.on === "head")) o.hat = false;
          if (l.only) o.art = l.art;
          if (o.art === "mainstreet") {
            const w = import_mainstreet.WEAR[id.replace("mainstreet-", "")];
            if (!w) throw new Error(`${id} cannot be drawn as Main Street art: only the people of that era have clothes for it. Ask for era: 'mainstreet', or add some to mainstreet.js`);
            o.toon = cartoon.traits({ ...l, toon: { ...l.toon, ...w.toon } }, l, (k) => hash(`${seed} ${id} ${k}`), vary, o.toon?.face || typeof o.toon === "string" ? void 0 : o.toon);
          } else if (o.toon && (typeof o.toon === "string" || "face" in o.toon)) {
            const t = this.face(o, o.toon);
            if (t) o.toon = t;
            else delete o.toon;
          }
          return o;
        }
        // toon: the cartoon's face, hair and skin. Give any part of it, the rest is filled in
        face({ look, seed }, want) {
          const l = this.looks[look];
          return l.era === "monsters" ? void 0 : traits(l, (k) => hash(`${seed} ${look} face ${k}`), want);
        }
        // a monster keeps the one it has
        person(want = {}) {
          return this._build(() => this._person(want));
        }
        async _person(want) {
          if (want.loadout !== void 0) throw new Error("A hardpoint loadout requires a mech.");
          const o = this.choose(want), l = this.looks[o.look], h = this.looks[o.head];
          if (!l || !h) throw new Error(`No such look: ${o.look} / ${o.head}`);
          if (!LEVELS.includes(o.quality)) throw new Error(`quality must be one of ${LEVELS.join(", ")}`);
          const cartoonish = o.art === "mainstreet";
          if (!cartoonish) o.quality = finest(h, finest(l, o.quality));
          const full = this.full && detailed(o.quality);
          if (!this.weave) await this.outfits();
          if (cartoonish) {
            if (full) await this.fine();
            return this.cartoon(o, l);
          }
          const own = (l.from || o.look) === (h.from || o.head), [body, face2, skin] = await Promise.all([this.piece(o.look, l, o.quality), this.piece(o.head, h, o.quality), this.skin(h.skin, full)]), meshes = [];
          let S;
          const top = (m2) => {
            let n;
            while (m2 && !(n = m2.name.match(/^(head|under|bare|hat|body)(_\d+)?$/))) m2 = m2.parent;
            return n?.[1];
          }, heads = ["head", o.hat && l.hat ? "under" : "bare"], add = (g2, want2) => g2.scene.traverse((m2) => {
            if (m2.isSkinnedMesh && want2(top(m2))) meshes.push(m2);
          });
          body.scene.traverse((m2) => {
            if (m2.isSkinnedMesh) S ??= m2.skeleton;
          });
          add(body, (n) => n === "body" || n === "hat" && o.hat || own && heads.includes(n));
          if (!own) for (const [g2, up2] of [[face2, true], [body, false]]) g2.scene.traverse((m2) => {
            if (!m2.isSkinnedMesh || !heads.includes(top(m2))) return;
            if (m2.material.name === "skin") meshes.push(neckline(m2, up2));
            else if (up2) meshes.push(m2);
          });
          const wide2 = o.build < l.build ? -(l.build - o.build) / (1 + l.build || 1) : (o.build - l.build) / (1 - l.build || 1), { root, skeleton: sk } = skeleton(S, this.bones, l.joints, wide2), names = S.bones.map((b) => b.name);
          const piles = { skin: [], parts: [], cloth: [] };
          for (const m2 of meshes) {
            const n = m2.material.name;
            piles[n === "skin" ? "skin" : n.startsWith("part:") ? "parts" : "cloth"].push(m2);
          }
          const eyes = {}, made3 = Object.entries(piles).filter(([, list]) => list.length).map(([k, list]) => [k, this.join(k, list, { ...o, wide: wide2, names, l, h, S, face: eyes, hats: (m2) => top(m2) === "hat", loose: own ? null : (m2) => top(m2) === "hat" })]), of = (k) => made3.filter((q) => q[0] === k).map((q) => q[1]);
          const u = root.userData, skirt = dress(of("cloth"), u.rest, u.bones, this.bones, sk.bones.map((b) => b.name), of("skin")), g = mergeGeometries(made3.map((q) => q[1])), m = new T11.SkinnedMesh(g, skin);
          if (!own) g.userData.join = u.rest.neck_01.p.y;
          m.name = "body";
          m.castShadow = m.receiveShadow = true;
          m.frustumCulled = false;
          root.add(m);
          m.bind(skirt ? new T11.Skeleton([...sk.bones, ...skirt.made], [...sk.boneInverses, ...skirt.inverse]) : sk, M6());
          if (eyes.l && eyes.skin) {
            const P = eyes.skin, y = eyes.l[1], n = eyes.nose = [0, 0, -9];
            for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.015 && P[i + 1] < y - 0.015 && P[i + 1] > y - 0.065 && P[i + 2] > n[2]) {
              n[0] = P[i];
              n[1] = P[i + 1];
              n[2] = P[i + 2];
            }
            eyes.wide = (eyes.l[0] - eyes.r[0]) / 2;
            delete eyes.skin;
            delete eyes.parts;
            root.userData.eyes = eyes;
          }
          root.scale.setScalar(o.tall);
          const p = Object.assign(new Person(this, root, o), { tris: g.index.count / 3, skirt, cloths: [...new Set(piles.cloth.map((m2) => m2.material.name))] });
          return equip2(p, o);
        }
        async cartoon(o, l) {
          this._open();
          const t = { ...o.toon, dye: o.toon.dye || cartoon.DYE[o.haircol] || "#" + o.haircol, fat: o.build }, hat = !!o.hat, made3 = (0, import_mainstreet.townsfolk)(this.bones, { ...PARENT, pelvis: "root" }, t, o.look, { quality: o.quality, hat }), { rest } = made3, root = new T11.Group(), bones = {}, order = Object.keys(this.bones);
          const list = order.map((n) => {
            const b = bones[n] = new T11.Bone();
            b.name = n;
            b.userData.w = M6().compose(rest[n].p, rest[n].q, V8().set(1, 1, 1));
            return b;
          });
          for (const n of order) {
            const b = bones[n], up2 = bones[rest[n].parent];
            (up2 ? up2.userData.w.clone().invert().multiply(b.userData.w) : b.userData.w.clone()).decompose(b.position, b.quaternion, b.scale);
            (up2 || root).add(b);
          }
          const far = (r, a, b) => r[a].p.distanceTo(r[b].p), arm = ["upperarm_r", "lowerarm_r", "hand_r"], size = arm.slice(1).reduce((s, k, i) => s + far(rest, arm[i], k) / far(this.bones, arm[i], k) / 2, 0);
          root.userData = grips({ cartoon: true, size: clamp6((size + cartoon.HAND) / 2, 0.6, 1), palm: cartoon.HAND, bones, hip: rest.pelvis.p.y / this.bones.pelvis.p.y, rest, pose: rest, at: Object.fromEntries(order.map((n) => [n, bones[n].userData.w])) }, rest);
          const m = new T11.SkinnedMesh(made3.geometry, this.drawn(o.look + hat + JSON.stringify(t), made3.draw, o.quality));
          m.name = "body";
          m.castShadow = m.receiveShadow = true;
          m.frustumCulled = false;
          root.add(m);
          if (made3.glass) {
            const { at: at2, r } = made3.glass, g = new T11.Mesh(cartoon.BOWL, cartoon.GLASS);
            g.scale.setScalar(r * cartoon.SIZE);
            g.name = "glass";
            g.position.set(0, at2 * cartoon.SIZE, 0).add(rest.head.p).applyMatrix4(bones.head.userData.w.clone().invert());
            g.renderOrder = 1;
            bones.head.add(g);
          }
          m.bind(new T11.Skeleton(list, order.map((n) => bones[n].userData.w.clone().invert())), M6());
          root.scale.setScalar(o.tall * cartoon.TALL);
          const p = Object.assign(new Person(this, root, o), { tris: made3.geometry.index.count / 3, skirt: null, cloths: [] });
          return equip2(p, o);
        }
        join(kind, list, o) {
          const n = list.reduce((s, m) => s + m.geometry.attributes.position.count, 0), G = new T11.BufferGeometry(), F = (k, T_ = Float32Array) => new T_(n * k), pos = F(3), nor = F(3), uv = F(2), si = F(4, Uint8Array), sw = F(4), c1 = F(3), c2 = F(3), kd = F(4), ed = new Int16Array(n * 4).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 32767 : 0), li = new Int16Array(n * 4), soft = [], ends = [], index = [];
          let at2 = 0;
          const neck = V8().setFromMatrixPosition(o.S.boneInverses[o.names.indexOf("neck_01")].clone().invert()).toArray(), [a, b] = [o.l.skull, o.h.skull], SK = b, top_ = o.names.indexOf("head"), refit = a && b && ((v, j) => [0, b[3], b[4]][j] + (v - neck[j] - [0, a[3], a[4]][j]) * b[j] / a[j] + neck[j]);
          for (const m of list) {
            const g = m.geometry, A = g.attributes, onHead = kind === "cloth" && SK && o.hats(m), hat = refit && o.loose?.(m), name = m.material.name, morph = g.morphAttributes.position, d = m.morphTargetDictionary || {}, t = morph?.[d[o.wide < 0 ? "thin" : "fat"]], w = Math.abs(o.wide), far = this.offset(o.S, m.skeleton), map = m.skeleton.bones.map((b3) => o.names.indexOf(b3.name));
            let a2 = [1, 1, 1], b2 = [0, 0, 0], k = [0, 0.6, 0, 0], sz = 1;
            if (kind === "skin") {
              a2 = rgb(HAIR[o.haircol]);
              b2 = rgb(o.h.tint || "ffffff");
              k = [0, 0.58, o.h.tone, o.h.stubble];
            } else if (kind === "parts") {
              const id = name.slice(5), p = this.parts[id], shoe = /shoe|boot|flat|bar$/.test(id);
              if (!p) throw new Error(`No picture for ${name}`);
              const tint = id.startsWith("eye-") ? null : /lash/.test(id) ? "14100e" : shoe ? o.l.shoecolour : HAIR[o.haircol];
              k = [SHEET + p.layer, p.rough, p.gain, 0];
              if (tint) {
                a2 = rgb(tint);
                b2 = [1, 0, 0];
              }
            } else {
              const [c, x, y] = (o.colours[name] || name).split("|"), p = this.cloth[c];
              if (!p) throw new Error(`No cloth called ${c}`);
              a2 = dyed(c, x || "ffffff", o.dye);
              b2 = dyed(c, y || x || "ffffff", o.dye);
              k = [2 * SHEET + p.layer, p.rough, p.metal, p.glow || 0];
              sz = 1 / p.size;
            }
            for (let i = 0; i < A.position.count; i++) {
              const v = at2 + i;
              for (let j = 0; j < 3; j++) {
                pos[v * 3 + j] = A.position.getComponent(i, j) + far[j] + (t && w ? t.getComponent(i, j) * w : 0);
                if (hat) pos[v * 3 + j] = refit(pos[v * 3 + j], j);
                nor[v * 3 + j] = A.normal.getComponent(i, j);
                c1[v * 3 + j] = a2[j];
                c2[v * 3 + j] = b2[j];
              }
              if (onHead) {
                let e = 0;
                for (let j = 0; j < 4; j++) if (map[A.skinIndex.getComponent(i, j)] === top_) e += A.skinWeight.getComponent(i, j);
                if (e > 0.5) brim([0, 1, 2].map((j) => pos[v * 3 + j] - neck[j]), SK).forEach((c, j) => pos[v * 3 + j] = c + neck[j]);
              }
              uv[v * 2] = A.uv.getX(i) * sz;
              uv[v * 2 + 1] = kind === "skin" ? A.uv.getY(i) : kind === "parts" ? 1 - A.uv.getY(i) : A.uv.getY(i) * sz;
              for (let j = 0; j < 4; j++) {
                si[v * 4 + j] = map[A.skinIndex.getComponent(i, j)];
                sw[v * 4 + j] = A.skinWeight.getComponent(i, j);
                kd[v * 4 + j] = k[j];
              }
            }
            if (kind === "cloth") {
              const [a3, b3, cape] = sewn(m, onHead);
              ed.set(a3, at2 * 4);
              if (o.l.era === "heroes" && !cape) for (let i = at2 * 4; i < at2 * 4 + a3.length; i += 4) {
                ed[i + 1] *= 0.3;
                ed[i + 2] *= 0.3;
              }
              li.set(b3, at2 * 4);
              g.boundingBox || g.computeBoundingBox();
              const { min, max } = g.boundingBox, thin = !onHead && max.y - min.y < 0.16;
              soft.push(thin || onHead ? 0 : Math.min(1, (this.cloth[(o.colours[name] || name).split("|")[0]].crease || 0) * 1.8));
              ends.push(at2 + A.position.count);
              if (thin && max.y < 0.5) for (let i = at2; i < at2 + A.position.count; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] += nor[i * 3 + j] * 3e-3;
            }
            if (name.startsWith("part:eye-")) for (const [k2, side] of [["l", 1], ["r", -1]]) {
              const c = [0, 0, 0];
              let n2 = 0;
              for (let i = at2; i < at2 + A.position.count; i++) if (pos[i * 3] * side > 0) {
                n2++;
                for (let j = 0; j < 3; j++) c[j] += pos[i * 3 + j];
              }
              o.face[k2] = c.map((v) => v / n2);
            }
            for (let i = 0; i < g.index.count; i++) index.push(g.index.getX(i) + at2);
            at2 += A.position.count;
          }
          if (kind === "cloth") {
            const f = list[0].geometry.userData.under ??= {}, id = list.map((m, i) => `${m.geometry.uuid}${soft[i]}`).join();
            (f[id] ??= under2(pos, nor, soft, ends, ["l", "r"].map((s) => ["calf_", "foot_"].map((b2) => V8().setFromMatrixPosition(o.S.boneInverses[o.names.indexOf(b2 + s)].clone().invert()))), o.face.parts)).forEach((k, i) => {
              ed[i * 4 + 1] *= k;
              ed[i * 4 + 2] *= k;
            });
          }
          if (kind !== "cloth") o.face[kind] = pos;
          for (const [k, a2, s] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2], ["skinIndex", si, 4], ["skinWeight", sw, 4], ["c1", c1, 3], ["c2", c2, 3], ["kind", kd, 4], ["work", ed, 4], ["lie", li, 4]]) G.setAttribute(k, new T11.BufferAttribute(a2, s, s === 4 && a2 instanceof Int16Array));
          G.setIndex(index);
          return G;
        }
        offset(S, own) {
          if (S === own) return [0, 0, 0];
          const at2 = (s) => V8().setFromMatrixPosition(s.boneInverses[s.bones.findIndex((b) => b.name === "neck_01")].clone().invert());
          return at2(S).sub(at2(own)).toArray();
        }
        // a borrowed head sits on this neck
        async thing(id, w, detail = "mid10") {
          detail = finest(w, detail);
          this._open();
          if (w.v) {
            if (!this._goods.has(w)) {
              const mesh = goods(w);
              mesh.material = this._steel ??= steel.clone();
              this._goods.set(w, mesh);
            }
            return this._goods.get(w).clone();
          }
          this._equipment.add(w.made ??= /* @__PURE__ */ new Map());
          const f = w.file.replace("{detail}", detail);
          const model2 = await cached(w.made, f, async () => {
            const I = await Promise.resolve().then(() => (init_import(), import_exports)), o = (await I.read(f)).scene;
            o.traverse((m) => {
              if (m.isMesh) m.castShadow = true;
            });
            if (w.on || w.mech) return o;
            const g = new T11.Group(), box = new T11.Box3(), size = V8();
            g.add(o);
            o.updateMatrixWorld(true);
            box.setFromObject(o).getSize(size);
            const long = [size.x, size.y, size.z].indexOf(Math.max(...size)), gun = w.hold === "pistol" || w.hold === "long";
            if (w.turn) o.rotation.set(...w.turn.map((d) => d * Math.PI / 180));
            else if (w.hold) o.rotation.set(0, 0, 0).fromArray(gun ? [[0, 0, 0], [0, 0, Math.PI / 2], [0, -Math.PI / 2, 0]][long] : [[0, 0, Math.PI / 2], [0, 0, 0], [-Math.PI / 2, 0, 0]][long]);
            const k = w.size ? w.size / size.getComponent(long) : 1;
            g.scale.setScalar(k);
            g.updateMatrixWorld(true);
            box.setFromObject(g);
            const c = box.getCenter(V8());
            c.z += w.grip?.[2] || 0;
            if (w.hold) o.position.sub(V8().set(c.x, gun ? c.y : box.min.y, c.z).divideScalar(k));
            else o.position.sub(c.divideScalar(k));
            const out = new T11.Group();
            out.add(g);
            return out;
          });
          return model2.clone();
        }
      };
      Person = class extends T11.Group {
        constructor(people, root, config) {
          super();
          this.people = people;
          this.root = root;
          this.config = config;
          this.add(root);
          this.bones = root.userData.bones;
          this.mixer = new T11.AnimationMixer(root);
          this.fits = {};
          this.worn = [];
          this.wearTickets = /* @__PURE__ */ new Map();
          this.stand = stand(root);
          this.clock = 0;
          this.lift = 0;
          this.base = root.position.y;
          this.mixer.addEventListener("finished", (e) => {
            if (e.action === this.now && this.then) this.play(this.then);
          });
          people._users++;
        }
        get weaponFit() {
          const f = this.config.weaponFit || {}, w = f.weapons?.[this.config.weapon] || f.weapons?.[this.kind] || {};
          for (const [k, o] of [["", f], ...Object.entries(f.weapons || {})]) if (!(o.size === void 0 || o.size > 0 && o.size < 100) || o.at && !(o.at.length === 3 && o.at.every(Number.isFinite))) throw new Error(`weaponFit${k && ` for ${k}`}: "size" is a number above 0 and "at" is three numbers, metres to the left, up and forward`);
          return { size: (f.size || 1) * (w.size || 1), at: [0, 1, 2].map((i) => (f.at?.[i] || 0) + (w.at?.[i] || 0)) };
        }
        async adjust(weaponFit) {
          const old = Object.values(this.fits), was2 = this.now, t = was2?.time || 0;
          this.config.weaponFit = weaponFit;
          if (!weaponFit) delete this.config.weaponFit;
          this.fits = {};
          await this.hold(this.config.weapon);
          if (this.asked) {
            await this.play(this.asked[0], { ...this.asked[1], fade: 0 });
            if (this.now !== was2) this.now.time = Math.min(t, this.now.getClip().duration);
          }
          for (const c of old) if (c !== this.now?.getClip()) this.mixer.uncacheClip(c);
          return this;
        }
        // the same person with their weapon another size or elsewhere, in the middle of a move
        get kind() {
          return this.config.weapon ? this.people.weapons[this.config.weapon].hold : "none";
        }
        get habits() {
          return this.people.looks[this.config.look]?.moves || {};
        }
        // how somebody stands, walks and fights with empty hands. `attack` can be a list, best first
        suit(want) {
          return this.kind === "none" && [this.habits[want]].flat()[0] || this.people.suit(want, this.kind, this.config.weapon);
        }
        about(name) {
          return this.people.moves[name];
        }
        // see Model in import.js for people who bring moves of their own
        get attacks() {
          return [.../* @__PURE__ */ new Set([this.suit("attack"), ...this.kind === "none" ? [this.habits.attack || []].flat() : [], ...this.people.attacks(this.config.weapon)])].filter((m) => this.about(m));
        }
        // every move that suits what is in the hand, best first. play('attack') makes the first
        // play('walk'), play('punch', { then: 'idle' }). 'idle', 'walk', 'run' and 'attack' suit whatever is in the hand
        async play(want, { fade = 0.2, loop, speed = 1, then = null } = {}) {
          const ticket = this.ticket = {}, name = this.suit(want), c = await this.fitted(name);
          if (this.gone || this.ticket !== ticket) return this;
          loop ??= this.about(name)?.loop ?? true;
          this.asked = [want, { fade, loop, speed, then }];
          this.then = then;
          const a = this.mixer.clipAction(c);
          a.reset().setLoop(loop ? T11.LoopRepeat : T11.LoopOnce);
          a.clampWhenFinished = true;
          a.timeScale = speed;
          if (this.now && this.now !== a) a.crossFadeFrom(this.now, fade, false);
          this.now = a.play();
          this.move = name;
          return this;
        }
        preload(moves2) {
          return this.people.preload(moves2, this);
        }
        async fitted(name) {
          const kind = this.kind, gun = this.config.weapon, id = `${name}/${gun}`;
          if (this.fits[id]) return this.fits[id];
          let c = await this.people.clip(name);
          if (this.fits[id]) return this.fits[id];
          const y = this.root.position.y;
          try {
            this.root.position.y = this.base;
            c = this.fit(c);
            if (this.root.userData.cartoon) c = steady(this, c);
            c = tail(this, sprawl(this, land(this, c)));
            const move = this.people.moves[name];
            if (this.skirt) c = drape(c, this.bones, this.skirt, move.loop ?? true);
            if (kind !== "none" && move.both === kind) c = (kind === "bow" ? draw : brace)(this, c, this.people.weapons[gun], move);
            else if (gun && kind !== "bow" && move.how !== "throw") c = (this.people.keep ?? clear)(this, c, this.people.weapons[gun], move.loop ?? true, name);
            if (gun) c = this.grasp(c, this.people.weapons[gun], this.people.holds[kind].side || "r", name);
            return this.fits[id] = c;
          } finally {
            this.root.position.y = y;
            this.root.updateMatrixWorld(true);
          }
        }
        grasp(c, w, s, move) {
          const got = !this.root.userData.cartoon && close(this, s, w);
          if (!got) return c;
          const mine = Object.entries(got.turns).map(([n, q]) => {
            const k = n + ".quaternion", m = this.about(move), own = m?.how === "throw" && c.tracks.find((t) => t.name === k), shut = q.toArray();
            return own ? new T11.QuaternionKeyframeTrack(k, [0, m.strike, m.strike + 0.08], [...shut, ...shut, ...own.createInterpolant(new Float32Array(4)).evaluate(m.strike + 0.08)]) : new T11.QuaternionKeyframeTrack(k, [0], shut);
          }), names = new Set(mine.map((t) => t.name));
          return new T11.AnimationClip(c.name, c.duration, [...c.tracks.filter((t) => !names.has(t.name)), ...mine]);
        }
        fit(c) {
          const k = this.root.userData.hip;
          return new T11.AnimationClip(c.name, c.duration, c.tracks.filter((t) => (t.name.endsWith(".quaternion") || t.name === "pelvis.position") && this.bones[t.name.split(".")[0]]).map((t) => {
            if (t.name.endsWith(".quaternion")) return t;
            const u = t.clone();
            u.values = u.values.map((v) => v * k);
            return u;
          }));
        }
        art(style = this.config.art) {
          if (!this.config.model && style === "mainstreet" !== !!this.root.userData.cartoon) throw new Error(`Main Street art is another body, so make the person again: people.person({ ...person.config, art: '${style}' })`);
          const head = this.features(style === "toon" && this.config.toon);
          paint(this.root, style, this.config.noir);
          shape(this.root, this.bones, style, head);
          this.config.art = style;
          return this;
        }
        // redraws them as 'regular', 'comic' or 'toon'
        toon(face2 = "sitcom") {
          if (!this.config.look || this.root.userData.cartoon) throw new Error("Only people made with people.person can have a made-up toon face, and Main Street people have their own");
          if (face2) this.config.toon = this.people.face(this.config, face2);
          else delete this.config.toon;
          return this.art();
        }
        // whose face they have as a toon: 'sitcom', 'wacky', { face: 'sitcom', nose: 'long' }, or null for their own
        features(t) {
          const u = this.root.userData, m = u.own?.mesh || this.root.children.find((c) => c.isSkinnedMesh && c.name === "body" && c.geometry.attributes.kind);
          if (!m || u.cartoon || !u.eyes?.nose) return;
          u.own ??= { mesh: m, geometry: m.geometry, eyes: u.eyes };
          const o = u.own;
          if (!t) {
            if (o.made) {
              put(m, o.geometry);
              u.eyes = o.eyes;
              o.made.geometry.dispose();
              o.made = null;
            }
            return;
          }
          const key2 = JSON.stringify(t);
          if (o.made?.key !== key2) {
            const P = this.people, off = new Set(Object.entries(P.parts).filter(([k]) => /^eye/.test(k)).map(([, p]) => SHEET + p.layer)), got = redraw2(o.geometry, o.eyes, t, { bone: m.skeleton.bones.findIndex((b) => b.name === "head"), own: (k) => off.has(Math.round(k)), hair: HAIR[this.config.haircol], detail: { high: 2, mid10: 1, mid: 1, low: 0 }[this.config.quality] ?? 1 });
            o.made?.geometry.dispose();
            o.made = got && { ...got, key: key2 };
            if (!got) return;
            put(m, got.geometry);
            u.eyes = got.eyes;
          }
          return HEAD[t.face];
        }
        // the same body with another face, made once and kept until it changes
        noir(palette = "classic") {
          if (palette) {
            noirOf(palette);
            this.config.noir = palette;
          } else delete this.config.noir;
          return this.art();
        }
        // over any style: 'classic', 'steel', 'neon', 'pulp', { palette: 'custom', accent: '#9a70ff', dots: true, grain: false }, or null for none. A ready-made model also takes 'mainstreet', on the body it has
        // The locomotion mixer keeps running. Sample only tracks under the first
        // spine joint and restore the mixer's values before it runs again.
        get actionMove() {
          return this.upper?.move ?? this.move;
        }
        get actionTime() {
          return this.upper?.time ?? this.now?.time ?? 0;
        }
        async playUpper(want, { loop, speed = 1, weight = 1, fade = 0.12 } = {}) {
          if (this.gone || this.beast) throw new Error("Upper-body playback requires a live humanoid");
          if (!Number.isFinite(speed) || !Number.isFinite(weight) || weight <= 0 || weight > 1 || !Number.isFinite(fade) || fade < 0)
            throw new Error("Use finite speed, 0 < weight <= 1 and a nonnegative fade");
          const ticket = this.upperTicket = {}, move = this.suit(want);
          if (!this.about(move) || this.only && !this.only.includes(want) && !this.clips?.list[want] && !this.clips?.as?.[want])
            throw new Error("Unavailable upper-body move: " + want);
          const clip = await this.fitted(move);
          if (this.gone || ticket !== this.upperTicket) return this;
          const bones = /* @__PURE__ */ new Map(), tracks = [];
          const spine = this.bones.spine_01 || this.bones.spine_02 || this.bones.spine_03;
          spine?.traverse((o) => {
            if (o.isBone) bones.set(o.name, o);
          });
          for (const track of clip.tracks) {
            const { nodeName, propertyName } = T11.PropertyBinding.parseTrackName(track.name);
            const bone = bones.get(nodeName);
            if (!bone || !["position", "quaternion"].includes(propertyName)) continue;
            const property = bone[propertyName];
            tracks.push({ property, base: property.clone(), value: property.clone(), read: track.createInterpolant() });
          }
          if (!tracks.length || !Number.isFinite(clip.duration) || clip.duration <= 0) throw new Error("No upper-body tracks for " + move);
          this._restoreUpper();
          const strikes = [this.about(move).strike].flat().filter((t) => t >= 0 && t <= clip.duration && Number.isFinite(t)).sort((a, b) => a - b);
          this.upper = {
            move,
            first: true,
            strikes,
            time: speed < 0 ? clip.duration : 0,
            duration: clip.duration,
            loop: loop ?? this.about(move).loop ?? true,
            speed,
            weight,
            fade,
            mix: fade ? 0 : weight,
            tracks
          };
          this._applyUpper();
          this.strings();
          return this;
        }
        stopUpper(fade = 0) {
          if (!Number.isFinite(fade) || fade < 0) throw new Error("Expected a nonnegative fade");
          this.upperTicket = null;
          const layer = this.upper;
          if (!layer) return this;
          if (fade && layer.mix > 0) layer.out = layer.mix / fade;
          else {
            this._restoreUpper();
            this.upper = null;
            this.strings();
          }
          return this;
        }
        _restoreUpper() {
          if (!this.upper?.applied) return;
          for (const t of this.upper.tracks) t.property.copy(t.base);
          this.upper.applied = false;
        }
        _applyUpper() {
          const u = this.upper;
          if (!u || u.applied) return;
          for (const { property, base, value, read: read2 } of u.tracks) {
            base.copy(property);
            value.fromArray(read2.evaluate(u.time));
            if (property.isQuaternion) property.slerp(value, u.mix);
            else property.lerp(value, u.mix);
          }
          u.applied = true;
        }
        _advanceUpper(u, dt) {
          if (u.out) {
            u.mix = Math.max(0, u.mix - Math.abs(dt) * u.out);
            if (u.mix < 1e-10) {
              this.upper = null;
              return;
            }
          } else {
            if (u.fade) u.mix = Math.min(u.weight, u.mix + Math.abs(dt) * u.weight / u.fade);
            const end = u.time + dt * u.speed;
            u.epsilon = 8 * Number.EPSILON * Math.max(1, Math.abs(end));
            u.loops = u.loop ? Math.floor((end + u.epsilon) / u.duration) : 0;
            if (!Number.isSafeInteger(u.loops) || !Number.isFinite(end)) throw new RangeError("Invalid upper-body time step");
            u.time = clamp6(end - u.loops * u.duration, 0, u.duration);
          }
          this._applyUpper();
        }
        update(dt) {
          const a = this.now, u = this.upper, t = u?.time ?? a?.time;
          if (u) this._restoreUpper();
          this.mixer.update(dt);
          if (u && this.upper === u) this._advanceUpper(u, dt * this.mixer.timeScale);
          this.strings();
          if (this.worn.length) this.stir(dt);
          if (u) {
            if (u !== this.upper || u.out) return;
            const step3 = dt * this.mixer.timeScale * u.speed, end = t + step3;
            if (step3 > 0 && u.strikes.length) {
              const first = u.first;
              u.first = false;
              for (let cycle = 0; cycle <= u.loops; cycle++) {
                for (const s of u.strikes) {
                  if (!cycle && s <= t + u.epsilon && !(first && t === 0 && s === 0)) continue;
                  if (cycle * u.duration + s > end + u.epsilon) break;
                  this.dispatchEvent(this.strike());
                  if (this.upper !== u || u.out) return;
                }
              }
            }
            if (!u.loop && (step3 > 0 && end >= u.duration - u.epsilon || step3 < 0 && end <= u.epsilon)) {
              if (u.fade && u.mix) u.out = u.mix / u.fade;
              else {
                this._restoreUpper();
                this.upper = null;
                this.strings();
              }
              this.dispatchEvent({ type: "upperfinished", move: u.move });
            }
            return;
          }
          if (!a || dt * this.mixer.timeScale * a.getEffectiveTimeScale() <= 0) return;
          const strikes = this.about(this.move)?.strike;
          if (strikes == null) return;
          const crossed = (s) => a.time < t ? s > t || s <= a.time : s > t && s <= a.time;
          if (Array.isArray(strikes)) {
            for (const s of strikes) if (crossed(s)) this.emitStrike();
          } else if (crossed(strikes)) this.emitStrike();
        }
        emitStrike() {
          this.dispatchEvent(this.strike());
        }
        strings() {
          const h = this.held;
          if (!h) return;
          if (h.userData.bow) strung(this, this.people.weapons[this.config.weapon], this.people.moves[this.actionMove]);
          const m = this.about(this.actionMove);
          h.visible = !(m?.how === "throw" && this.actionTime >= m.strike && this.people.shot(this.actionMove, this.config.weapon).look === "self");
        }
        // what was thrown is no longer in the hand
        strike() {
          this.updateWorldMatrix(true, true);
          const m = this.about(this.actionMove) || {}, w = this.people.weapons[this.config.weapon], how = m.how || "melee", shot = this.people.shot(this.actionMove, this.config.weapon), dir = V8().set(0, 0, 1).transformDirection(this.matrixWorld), at2 = V8();
          if (this.kind === "bow" && how === "shoot") this.bones.hand_l.getWorldPosition(at2);
          else if (this.held && !(how === "melee" && /kick|punch/.test(this.actionMove))) at2.fromArray(w.tip ??= tip(this.held, w)).applyMatrix4(this.held.matrixWorld);
          else {
            let far = -Infinity;
            for (const k of how !== "melee" ? ["hand_r"] : this.upper ? ["hand_r", "hand_l"] : ["hand_r", "hand_l", "foot_r", "foot_l"]) {
              const p = this.bones[k]?.getWorldPosition(V8()), d = p?.dot(dir);
              if (d > far) {
                far = d;
                at2.copy(p);
              }
            }
          }
          return { type: "strike", person: this, move: this.actionMove, how, weapon: this.config.weapon || null, at: at2, dir, shot, ...shot?.turn && { seek: this.target ?? null } };
        }
        // person.target = jet: what a Stinger goes after. Without it, it flies straight on
        pose(t) {
          this._restoreUpper();
          const a = this.now;
          if (a) {
            this.mixer.stopAllAction();
            a.reset().play();
          }
          this.mixer.setTime(t);
          this._applyUpper();
          this.updateMatrixWorld(true);
          this.strings();
          if (this.worn.length) {
            for (const h of this.worn) h.userData.angle = 0;
            this.clock = 0;
            this.stir(t);
            this.updateMatrixWorld(true);
          }
        }
        // jump to a moment, for stills and sprite sheets. setTime winds the clock back, which would leave a fade from the last move stuck at its start
        async hold(name) {
          const w = name && this.people.weapons[name];
          if (name && !w) throw new Error(`No weapon called ${name}`);
          if (w?.mech) throw new Error("This weapon needs a mech mount.");
          const ticket = this.holdTicket = {};
          const m = w && await this.people.thing(name, w, this.config.quality);
          if (this.gone || ticket !== this.holdTicket) return this;
          this.stopUpper();
          this.held?.removeFromParent();
          this.held = null;
          const was2 = this.config.weapon;
          this.config.weapon = name || null;
          const { size, at: at2 } = this.weaponFit;
          if (w) {
            const side = this.people.holds[w.hold].side || "r", g = this.bones["grip_" + side];
            if (g) {
              m.matrix.copy(seat(m, w, g.userData, side, (this.root.userData.size || 1) * size, g.userData.k, w.hold === "long" ? void 0 : at2));
              m.matrixAutoUpdate = false;
              g.add(m);
              this.held = m;
              if (w.string) {
                string(m, w, this.people._bow ??= bowParts());
                this.strings();
              }
              if (this.config.art !== "regular" || this.config.noir) {
                this.art();
                await drawn(m);
              }
            }
          }
          if (this.gone || ticket !== this.holdTicket) return this;
          if (was2 !== this.config.weapon) {
            this.dispatchEvent({ type: "weapon", weapon: this.config.weapon });
            if (this.asked) await this.play(...this.asked);
          }
          return this;
        }
        async wear(name, on = true) {
          const g = this.people.gear[name];
          if (!g) throw new Error(`No gear called ${name}`);
          const slot = g.on || name, ticket = { name };
          if (on || this.wearTickets.get(slot)?.name === name) this.wearTickets.set(slot, ticket);
          const m = on && await this.people.thing(name, g, this.config.quality);
          if (this.gone || on && this.wearTickets.get(slot) !== ticket) return this;
          if (!on && !this.config.gear?.includes(name)) return this;
          const off = (h) => h.userData.gear === name || on && g.on && h.userData.on === g.on, gone = new Set(this.worn.filter(off).map((h) => h.userData.gear));
          for (const h of this.worn) if (off(h)) h.removeFromParent();
          this.worn = this.worn.filter((h) => !off(h));
          this.config.gear = [...(this.config.gear || []).filter((n) => n !== name && !gone.has(n)), ...on ? [name] : []];
          if (g.on === "arm") hide(this, "lowerarm_l", false);
          if (g.on === "feet") this.lift = 0;
          this.root.position.y = this.base;
          if (on && g.on) {
            const l = put2(this, name, g, () => m.clone());
            this.worn.push(...l);
            if (l.length && g.on === "arm") hide(this, "lowerarm_l", true);
            if (l.length && g.on === "feet") this.lift = Math.max(0, (g.size || 1) * this.seats.tall / 2 - this.seats.at.feet[0].p[1] - (g.at?.[1] || 0) * this.seats.tall);
          } else if (on) {
            const u = this.root.userData, b = this.bones[g.bone];
            if (!b) return this;
            const h = new T11.Group();
            h.userData.gear = name;
            h.add(m);
            h.matrix.copy(u.at[g.bone]).invert().multiply(M6().compose(u.pose[g.bone].p.clone().add(V8().fromArray(g.at || [0, 0, 0]).multiplyScalar(u.hip)), Q7(), V8().setScalar(u.hip)));
            h.matrixAutoUpdate = false;
            b.add(h);
            this.worn.push(h);
          }
          if (this.worn.length) this.stir(0);
          if (on && (this.config.art !== "regular" || this.config.noir)) {
            this.art();
            await drawn(this.root);
          }
          return this;
        }
        get seats() {
          return seats(this);
        }
        // where a hat, a pack and the rest go on this one
        stir(dt) {
          this.clock += dt;
          if (this.lift) {
            const p = this.bones.pelvis, y = p && this.root.worldToLocal(p.getWorldPosition(V8())).y;
            this.root.position.y = this.base + this.lift * clamp6((y / this.seats.hip - 0.4) / 0.4, 0, 1);
          }
          stir(this, dt, this.clock);
        }
        // on wheels they stand higher, but not once they are lying down
        dispose() {
          if (this.gone) return;
          this.stopUpper();
          this.gone = true;
          this.people._users--;
          this.dispatchEvent({ type: "dispose" });
          this.mixer.stopAllAction();
          this.removeFromParent();
          this.features();
          paint(this.root);
          this.root.traverse((m) => {
            if (m.isSkinnedMesh) {
              this.free(m);
              m.skeleton.dispose();
              m.material.userData.leave?.();
            }
          });
        }
        // gives back what they held on the graphics chip
        free(m) {
          m.geometry.dispose();
        }
      };
      steel = new T11.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25, side: T11.DoubleSide });
      made2 = /* @__PURE__ */ new WeakMap();
    }
  });

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    People: () => People,
    clear: () => clear,
    drawn: () => drawn,
    line: () => line,
    rides: () => moves,
    tip: () => tip,
    wide: () => wide
  });
  init_people();
  init_hands();
  init_people();
  init_riders();
  init_art();
  return __toCommonJS(stdin_exports);
})();
return library
}
