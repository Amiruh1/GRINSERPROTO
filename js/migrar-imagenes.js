'use strict';
// Grinser · pasa a la carpeta img/ las imágenes de productos que estaban enlazadas desde otras webs.
// Las imágenes ya están descargadas y convertidas a WebP en img/<categoría>/<marca>/<modelo>/.
// En el panel aparece el botón «Pasar imágenes a img/» mientras algún producto siga usando el enlace antiguo;
// al pulsarlo se cambia la ruta en Google Sheets. Para traer fotos nuevas: npm run traer-imagenes.
(function () {
  // id del producto: [ruta nueva en img/, enlace antiguo]
  const IMAGENES = {
    "p-mwwi2tlftsxa": ["img/fotocopiadoras/ricoh/imc-2000.webp", "https://www.ricoh-americalatina.com/media-library/im-c2000-color-laser-multifunction-printer.png?id=31808530&width=980"], // RICOH IMC 2000
    "p-mwwx75oxts7c": ["img/fotocopiadoras/ricoh/im-c300.webp", "https://www.ricoh-europe.com/media/IMC300-left-486x320_tcm100-80167.png"], // RICOH IM C300
    "p-mwx2yyj3srx6": ["img/fotocopiadoras/ricoh/im-430.webp", "https://assets.rbl.ms/31808381/origin.png"], // RICOH IM 430
    "p-mwx399oqvy7j": ["img/fotocopiadoras/ricoh/im-350.webp", "https://www.ricoh.es/media/IM350F-front-simple-486x320_tcm77-83876.png"], // RICOH IM 350
    "p-mx0l1u2qo4ay": ["img/plotter/hp/designjet-t2530.webp", "https://www.ofimaticasz.com/wp-content/uploads/2019/07/PLOTTER-HP-T2530-NANOTRONIC.png"], // HP DesignJet T2530
    "p-mxfqz75w1ehx": ["img/toner/konica-minolta/tn118-tn116/tn118-tn116.webp", "https://m.media-amazon.com/images/I/61AyhumCPFL.jpg"], // TONER TN-118 / TN-116
    "p-mxil3kzenyy4": ["img/repuestos/ricoh/unas-de-fusora-ricoh-mp-2000-2500-2020-2018-2015.webp", "https://www.fotocopiadoras.pe/web/image/product.product/783/image_1024/%5BAE044073%5D%20U%C3%B1as%20De%20Calor%C2%A0De%20Unidad%20Fusora%20%28Stripper%20Pawls%29%20Original%20Ricoh%20Mp%20305%20Spf?unique=c7aebbb"], // UÑAS DE FUSORA RICOH MP 2000/2500/2020/2018/2015
    "p-mxilbi7f5wmy": ["img/repuestos/ricoh/unas-de-fusora-ricoh-mp-5000-5001-5002-4002-5002.webp", "https://www.copycomservice.com/wp-content/uploads/2023/11/UNA-DE-RODILLO-DE-CALOR-RICOH-MP-500-5001-5002-1.webp"], // UÑAS DE FUSORA RICOH MP 5000/5001/5002/4002/5002
    "p-mxilh6jpvzcm": ["img/repuestos/ricoh/unas-de-cilindro-ricoh-mp4000-5000-5001-5002.webp", "https://www.copycomservice.com/wp-content/uploads/2023/11/UNA-CILINDRO-RICOH-MP5000.webp"], // UÑAS DE CILINDRO RICOH MP4000-5000-5001-5002
    "p-mxjulmfgywla": ["img/toner/konica-minolta/tn414/tn414.webp", "https://greendata.com.pe/cdn/shop/files/Toner-Konica-minolta-Compatible-TN-414-Negro-26K-363.jpg?v=1760219781&width=810"], // TONER TN414
    "p-mxjuxtyda3cj": ["img/toner/konica-minolta/tn323/tn323.webp", "https://www.cybermarket.pe/wp-content/uploads/2021/08/Konica-TN-323.png"], // TONER TN323
    "p-mxjv7nt1tco2": ["img/toner/konica-minolta/tn211/tn211.webp", "https://evostore.pe/wp-content/uploads/2023/06/toner-konica-minolta-tn-211-NEGROO.jpg"], // TONER TN211
    "p-mxjw5ifi96fm": ["img/toner/konica-minolta/tn812/tn812.webp", "https://images.openai.com/static-rsc-4/fT1sHVG0ybF-Th7g6et092YfBUKYqSLIZ4TyHln-w4DiUX692J7gsCsyDdwFSVkrg1oQ5t3ZKWqneZKq1RCZy-m7mRpWqC2hGR00S1bH-78-1ioszhLxEb6LnBAMgSErNmWabOgfl6gPpUFMn_Z7ssIfXZ9JCZbo3cWufuSVzYKSPIcjzb8B2aO700bIx2dJ?purpose=fullsize"], // TONER TN812
    "p-mxjwjoamphl9": ["img/toner/konica-minolta/tn324/tn324-negro.webp", "https://images.openai.com/static-rsc-4/ZhsbgpTl8LWXOePbNMEz--15yzlV-GBfCI7ULS0cbGHauHl-IDEjFWJIdqJ3wGKCW6G0crENcIwbuEIv1VVoSBFm8Zx3Rmk_NN5JPjYeF9kF5uNROoa8bXxc06Ld3Vv9hMB0zozvh1tLImA8ZkfCSMec2HCYn7VMVR8a8VAu9LXqf6EymiHsTcWuRRnV_OgO?purpose=fullsize"], // TONER TN324 NEGRO
    "p-mxjws5p0nmb8": ["img/toner/konica-minolta/tn324/tn324-magenta.webp", "https://images.openai.com/static-rsc-4/e95Oo3dYv6jv6gWBY5DH-e35Yo9L47zxlyJ4SVh-p4yJefKdWbXWnjw9adfzvcARK1XjcOctIkocY_hBboyO_NzPwhV-UQHgfNfGUncy6Elj_aYLv2uO4kmjnDF-T3XKvLeKN1Kyie_eXiEmQ8iNzAKwl2s_dgE3-8442K1lNswItXe-mb3s1rDJkKxBhptA?purpose=fullsize"], // TONER TN324 MAGENTA
    "p-mxjx24g9xen3": ["img/toner/konica-minolta/tn324/tn324-amarillo.webp", "https://images.openai.com/static-rsc-4/rbUMR7tBayP3NDpT2YMAyT_mu3uoIma9ZBPzRyAAs3j_8oiMvfQfgo3UmLNpbt3-1608XNlDtCY6UuPBdoKPVuwYt0hxlu0FmFg9QUEjd8p4Q89YphUtAXmyl-NQNo6sxJM8FD8IUx226hLFzFq1zD0Zr7n-6LbpVoApCrq-GFKrfT_HsRSDXbDecXMYfrcY?purpose=fullsize"], // TONER TN324 AMARILLO
    "p-mxjx50ulopok": ["img/toner/konica-minolta/tn324/tn324-cyan.webp", "https://images.openai.com/static-rsc-4/U2X4_O0FX0kiMUSeoZf8Gzg5MRbI0x8fvfYBbc9iqRV3S8hMSJcPc0yUOd-zvZih4eWT-r_CbMoEODyjaTldEktHT3-sFqiOzYTpRBrEUuW5lLqP28n901CRJOlJzMds39EWP1sRcJAsOAJIwMz3Pqn4WjxLHPwawFbIRg6zLD5Wu9a4usd4jxVQDjZdEfwl?purpose=fullsize"], // TONER TN324 CYAN
    "p-mxjx9x0cnmzr": ["img/toner/canon/gpr58/gpr58-negro.webp", "https://images.openai.com/static-rsc-4/iIpWUnYxrbQg1RMQtEiq4xmGfiseJy5L8JdTXbjrOE6U1x1SxthmmBhQakmczN20N45eMaRUv2-CclsaF3o9UZkZtyCdo22vkEQxMt4gptwTNtbviYp6r0vm62JD94JYtXG4UF_nLCKRa1ZWq0ZLHPlgETKwnFUAFHyfBs4kFLlytlgB6ZzqDunuAOLG6MjD?purpose=fullsize"], // TONER GPR58 NEGRO
    "p-mxjxfarl2bqz": ["img/toner/canon/gpr58/gpr58-cyan.webp", "https://images.openai.com/static-rsc-4/wUd-FHkFkNQoAqoZEQKR1uABPh6DLAJam3e-AnU_J_AQm36iw8A9r32qplHhrnH2fPV_jwl_A2DCKhwRhUYBPKioauhvJIuKxPXApX-GHkVyFxanBqg6sXfybyvUY3oCDuzZXXzSry2ySx8UmIlFiTjd19SkMjmyFLGU1zWwM32kGAf3cBPdS1gW7SnyMbfy?purpose=fullsize"], // TONER GPR58 CYAN
    "p-mxjxirli7plh": ["img/toner/canon/gpr58/gpr58-magenta.webp", "https://images.openai.com/static-rsc-4/r-N37_UDD19Q-cPyxBF11qQijWd2xKEMSYVOHGG_gfWkWgLRsR0Z4I0_JpBwZNKXIVh38BNdnf_nT235CnqEo2qzbEfSfgAgHqLNkzmLFyYlFvTsOKED05v_ufwHNH0U06Ix1Bg785fexQr5eplXYZ4u6AnbGNwQPPSk-FyE9kO9kQ9xdmEqFdMKTJ4VFoGY?purpose=fullsize"], // TONER GPR58 MAGENTA
    "p-mxjxmg9ztrhl": ["img/toner/canon/gpr58/gpr58-amarillo.webp", "https://images.openai.com/static-rsc-4/EE7eVK30YVpsWdxMZjQvauK4gol71Du60lNEmOrvLsRU9S01oOKOzeG-B8QbNCIEDhtsyW53F9xc0c_BIEeuQfRr0ZiTVDWemu3c3Iy7M9EE9uyVNgrSly7UoVqpApO8bqUwYoGF-0TPTrl_nQlSJwfC2aP3SiTmwnvqlR06akfUMEjcKU_EgTsZxSLWhhND?purpose=fullsize"], // TONER GPR58 AMARILLO
    "p-mxl15i5yjehv": ["img/toner/konica-minolta/tn321/tn321-negro.webp", "https://images.openai.com/static-rsc-4/hm-aDZRxtm6qvo84hDqOZuvu2bszdlxSR54qBErn37wbTpIhN5hqxY1Iknaj9dj6GNKXavJkFgyQPOe4YK5PITDQL6rVLVDe9ZOxyZllnA10TlD6AhOZgjNbBYv0L4zcTjwCwAJMBhiEN76gEojXe2cDqpuIIeGltAUiR7pYQ60AylyBjuPB7foI2svlEZfh?purpose=fullsize"], // TONER TN321 NEGRO
    "p-mxl1fa4lxisv": ["img/toner/konica-minolta/tn321/tn321-magenta.webp", "https://images.openai.com/static-rsc-4/BigyQbCh-2i0rwQ8X-6iUr9_JzFt3rfTBGLU0S-kXy_L_1FdLCjk1Kk77lVpdouz9iPUx7zNz7tfb-zrZkELD_weXEn1AyqMZOLtUvg4hdcD421c68QLCn_jp0Iumy-OBKbaUJHkh8BCHgFsQAx6cxDhtzfun_Rpzaunq8wsG5flG7ao_QO0NjCtV7fTKRzg?purpose=fullsize"], // TONER TN321 MAGENTA
    "p-mxl1hymliav3": ["img/toner/konica-minolta/tn321/tn321-cyan.webp", "https://images.openai.com/static-rsc-4/2B9uCGDceuITzWNTwFeBqNxNyciAiGh1InEiXJ25IsVNE6VbyaCLoorQR4s_76lyx0vlC9TlBJiy5YA4eqq8PRDvQxV6DGIh5mv3xel_LH1kJu14C9tHE8oGK77XEubHiCQXtz5kIIjVGvX7Mn7NIjd-gUNOJd2KmEtgmi3c_2xdwqWQwvDgMqyMz38-kTOr?purpose=fullsize"], // TONER TN321 CYAN
    "p-mxl1l4bgulyd": ["img/toner/konica-minolta/tn321/tn321-amarillo.webp", "https://images.openai.com/static-rsc-4/ehLrI_oFYpILUyu8q0J2KG51ADfJGfp3Ps0o-uFESuX1FOhWeYXDOgmQZ6zMn8bLuE_O6fYJFgoZZ8qRTEpVk3e4mcVOQzKr_B0HlYYwzmWqg0VtmeMsHGrtdDJ_nsUVGFyyD1sYD8rq6ddZ-Z1FcPvNvxnPX09SgwBlvUHXYF57yRJB6eM7hYWjuxWFGoHk?purpose=fullsize"], // TONER TN321 AMARILLO
    "p-mxl1r6m42yl0": ["img/toner/konica-minolta/tn223/tn223-negro.webp", "https://images.openai.com/static-rsc-4/F96MGM10x_tDbset-NH0YnrTwzOdKzGCvhcDAGRN_iHHwr1NmWU_3WjNi0nUUbI0JfpkQoMN4dyQB_85i-lNnpWe_ltWqEJME5of5jq4QEDUHTZfE730qmSwW6Benu67M-0v9vLWTN2-f5gl7mGkVySc6FUnmNRXXNS_CweDDCsIJl0r70tEDp8kTfHYGfC2?purpose=fullsize"], // TONER TN223 NEGRO
    "p-mxl2nat7e0he": ["img/toner/konica-minolta/tn223/tn223-magenta.webp", "https://images.openai.com/static-rsc-4/5L1Uu5yqoOgIiFq9OPsac23vVJEke-OH6oc8RVEmzllivFxA4epK0tlmuSofWPpTKYoSyvEbzK50ERyC3vamqAUALRPptquhNe_GqqzRtqJwj3ijlHBU-9VK8wCD6QSuRWVNtmpIEMu9cAYN-7TxwhMvssD78cndW4ZNyJwdS8ZIwyT5jX4mkZw_ZcI3A9y_?purpose=fullsize"], // TONER TN223 MAGENTA
    "p-mxl2vzxkexl9": ["img/toner/konica-minolta/tn223/tn223-amarillo.webp", "https://images.openai.com/static-rsc-4/BFWmfLWOsE2kvduWwFsFiIyKnMyhh5bO6RjF_DfiSB8Qd58o0lVXSvSZS2-y4iNhFnXeGUHnaIZVw04Edudz6nXNMyI9GDZ9TPpAxzZEOESnMdqnfuZ7PTYkxKfyFhHuY8dxekzfycMCfJ4K-G0enWINMgYms9QnUdQMDwspZp8R2aV3DVqAFPd64MmsALyH?purpose=fullsize"], // TONER TN223 AMARILLO
    "p-mxl2y3q8dzq0": ["img/toner/konica-minolta/tn223/tn223-cyan.webp", "https://images.openai.com/static-rsc-4/sDBC-A3UnDCbKLzrzMU9hhdwDd89mqVWYp1SRkfxC3SrFXMhpRPrHKcla3vOlg00mpO6r2INYn6PBcjyynwVlceQ2rCPKGFpaP0NSD1BhGt1zyOEPb0M9mwyDgJji9XbG8iWXXHKlnMmR84uw0kkjb-h66HgiszjpvSnEadJOQa7gknhsCyOqtsDLrpGmqnv?purpose=fullsize"], // TONER TN223 CYAN
    "p-mxl3lje5eauf": ["img/toner/konica-minolta/tn328/tn328-negro.webp", "https://images.openai.com/static-rsc-4/UTGke_0nWxmJCBgpwxujitpNaZWn8pZSBc1GOlmU0JG_C8IG9JmDANKEKJ7C805tpM4L8_iYeKv_HN_Y0nTy1XBiwtgslnwvegbo6E_nxHUZXcEhpaGAEzml5HPY1kdPd2yd9p_6PRkEUYwnMMuqCOZN_V7LCrgEbaBwmamBrOiO2BUOLfifCEFwa8kL_CbZ?purpose=fullsize"], // TONER TN328 NEGRO
    "p-mxlgdpz7lvfe": ["img/toner/konica-minolta/tn328/tn328-cyan.webp", "https://images.openai.com/static-rsc-4/-_uAfTT_hql8WhNMZF6t0JT3EQDTgGIgbpPMG0iq8Dlx1Zag-wg9onv5t_gGBrYd19KSx0pCbkx_vJKVs6zzEuMLAh9nXBlCAH7kwggWerNhaPgxwJJ2RxeCBSK8kni_rQEnBGRp-OKUjQaCqoGvJAyYL9HcIFrneRk7q8KNHXwjk_7duJ4xCP434vS6mv22?purpose=fullsize"], // TONER TN328 CYAN
    "p-mxlhcnas8r3m": ["img/toner/konica-minolta/tn328/tn328-magenta.webp", "https://images.openai.com/static-rsc-4/8HhCF2b_4JoUdPng855vpzAXpuImPENpO-UrVn6KQNMIdEOzVhQyXoftgTpIIO8kuXntja_w5jV34w0tYpURw-iGOgsjNDvp4nK4vOAbpZ9_1psbpTXxAvFpa2rRpem5VHzxSPOyli73JosGkjsQvpdaj3LsvApX3GE4kVjHD-zBcOS5ZiO6PQsXNZOBkIdJ?purpose=fullsize"], // TONER TN328 MAGENTA
    "p-mxlhf9nuk0ji": ["img/toner/konica-minolta/tn328/tn328-amarillo.webp", "https://images.openai.com/static-rsc-4/dQ3Lkr99T2W58Ya21kfKVWMBoqcQAWqX6pWd2wj3iTmKxyYQkzcZ_lt-jgr-paW7HQD-n6X9xYnFZVQMZ4VnpO_zitbkMCbosvxqidvh36FmSFwdNEUv-xpdEVQvyTwsRhvvc45DwQ49OYQTHg-2azVlRoesnOFlFzUsLCKU2vceE02wGpxkw22UWG7-m6eV?purpose=fullsize"], // TONER TN328 AMARILLO
    "p-mxlhirwyl0tu": ["img/toner/ricoh/mp301/mp301.webp", "https://images.openai.com/static-rsc-4/DHL6oo23ZXPiXDhjNGwq2qyIkW1iKUPE7Foy5k2Cce4z3SUiAskj5klzPnJqegh2q7fvru7u4mRtN0-WOLAEZu6gFgm_hm6UxERdboRbtV9VXBs2AuSczV232rVA_kDtpYvxt8agHYQ5geG0Q632qcoLrPPPfchOQKJvSz7GfZlfHZm6N_2VDeO0ACXWkSjW?purpose=fullsize"], // TONER MP301
    "p-mxmia0dxr5c2": ["img/toner/ricoh/mp2220d/mp2220d.webp", "https://images.openai.com/static-rsc-4/ZpZFuV9JrLeFuijDjFlCiaevtRzDCNGJ7Jr3MquEOs-mpKii39eOwoWTrkMe2y5GzL8Pm8l7iyDnzeOcAftK16Mag8n-hezkzQxQoZczO8tWD3rGcxEHLDUQrEyC0vMUSC8iVVocDq9_mSXr1mGF_zA3Lwstf54PPxESubt8t83xUSd3isM8X7dbsA7IwxUi?purpose=fullsize"], // TONER MP2220D
    "p-mxmjc6bu8k5y": ["img/toner/ricoh/mp305/mp305.webp", "https://images.openai.com/static-rsc-4/kuy-owPbzBSL3FCZyDwU5VxBNLbM4XCiY04epKRHZZ1Y8Uer-yUFnvfanYVM9ZGlTUbtnUQsPaXaguOc-GfF9Nlbe_F04PyWh_tcxFydZ0juom0psqEba50Rj9XJr2XLlrQCD4Ph0oLyTQhTcbBeuwF5gVU1ufMLsER4gPK48ovXu8JQ9BX1rf7zid0yCwlg?purpose=fullsize"], // TONER MP305
    "p-mxmphbptga4n": ["img/toner/ricoh/mp4500/mp4500.webp", "https://images.openai.com/static-rsc-4/-jDoXT12QLixhRevKs86p4p4PvZOwkTSGW2wzqlqB-SIsRxpt7jhKEQGV9_REhLaGBnoYL0Iats4r3tfJljnjW5FxtxeygLqwILufzxp2SLcEamNfs-98aBvTO0dpUwIVgpRHoygcwzbQX-iWdWfYC9QW6tLJ1ryH7gA-0dyhjFo_pbZ_03wfRjO_k-zGvHs?purpose=fullsize"], // TONER MP4500
    "p-mxmroud2dy1l": ["img/toner/ricoh/mp3554/mp3554.webp", "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR4Kvx0GgbJwsHr0B85KyKB65yjeekdJafS8QaNSlHAZ-CJbmS3CJj8HgtN&s=10"], // TONER MP3554
    "p-mxms1m82t3wt": ["img/toner/ricoh/mp6054/mp6054.webp", "https://images.openai.com/static-rsc-4/FyG-VAxGM8w5HdmTbZEIljKNunSGffCdG3W8c1iJ1KoG4s5w4JNxVK9sShtTMwdR-u7P_KFAf5GZz5ln6VOrYBv7HGrZiZqH9ZiMvIedmN7Ko2V4rzB6hTWxM9Iuxo2mfIhUb9wRyCBDiTbW56wSR2OUzrr-5WTqVNlgT1w6bYa3gbQlvaerSyQR1YjWAm19?purpose=fullsize"], // TONER MP 6054
    "p-mxmskwgltdkj": ["img/toner/ricoh/6210d/6210d.webp", "https://images.openai.com/static-rsc-4/WjzH726JOAx0VGY9-9xg4fBFN4z5ksDAAfEMs-AGa1k8jurdid5M5J1lpUJi4NpZUMceD8XQkp7TrThZTbVQ_uNI9nBuSWsWWOQIrYkKVUnsn0OutHVmbBb-MPTypmTv6Hxi6elT_tSvizmfRjWhXys2bgXVSsqx7nB1dDZf9zLc7yE0VkNsR5Ua8JweHSoc?purpose=fullsize"], // TONER 6210D
    "p-mxmssd8b62x8": ["img/toner/ricoh/mp501/mp501.webp", "https://images.openai.com/static-rsc-4/8Xsko0lAQX36bV5P8-QNxB-aVr1-ZHvmApzcqnXrw8dDCiqlBtPG4KbnjCeRxZ_WkywETYd8GYLpwzBZQD-Ht7js39xbxjOlOPAwMXITsIgbOMiqmUu99xmlcfQKeBkc0qRt5eIy7fiJgC6w9DKkGKJdn7J2UKl9ha7MVFN_oEwyb6xiCmYEvmVNVrBiWq3a?purpose=fullsize"], // TONER MP501
    "p-mxo6yg4d7vv2": ["img/toner/ricoh/im600/im600.webp", "https://images.openai.com/static-rsc-4/9BcigDJuEQCEVhfyQzjShLBtRutXIHqdXlOqXAmw5BNI6QSu_CJtanYpG07dkzuElT8jzvSA76CxP59i4_RnsxJYdtkLz6oBmcPEbL7uqN5aCBM8wHeN1-3pJ5E1jxF10QgPZJ89SoePHUvPTbZtII4smqvF9hAsuseeQCP3xhRh7jqUG-WNeEN1bm4QQHGp?purpose=fullsize"], // TONER IM 600
    "p-mxo7br1fcqoh": ["img/toner/ricoh/mpc306/mpc306-negro.webp", "https://images.openai.com/static-rsc-4/xEnH1z6QBCeHLHyGzFfw3oY6JM7SJpc7uiLmTd3b5NgUqcSZSRcg5EcJZpC_b1cCa92p8BZzNETJvWVdH5zCUOWLotW4c19v7nizL9BrIKHYl0G-VpoSkxoSUCGPSfRmp2fz9_ju1mQ8pJU_5e83mFgmBbj0c3pGmrFhTJ-WyUA-2D5pHx1N2KvcvSeCNULV?purpose=fullsize"], // TONER MPC 306 NEGRO
    "p-mxo7hmplv189": ["img/toner/ricoh/mpc306/mpc306-cyan.webp", "https://images.openai.com/static-rsc-4/Xjb9cC-SmgbfdtwxCXmVguTU9LZlvje0i0NsDlpqjAm8p06xorx-7lyBXi_6fAHhJPsTc_ySnumE6uQxsJLxeq6MsEImgwjw4OpujOj5GIyO0baLZfqOn9Y493XjR-UdvX3Sco_zrUDy-RZJSXevECY0Vk8hB1OyTWc9vt_lrg5ZZXwJyk02gz5F_F75emux?purpose=fullsize"], // TONER MPC 306 CYAN
    "p-mxo7nkjq5ui7": ["img/toner/ricoh/mpc306/mpc306-magenta.webp", "https://images.openai.com/static-rsc-4/TR-dgvZ4titwzdazAjfhTNqgPmX21VOqAd976gb4eFsbJ7t2J8lnjF9m4h9p_1s0u3Re2D7xc_QUky2IQBEfQUtAlnjWHf6kohXCS-Zyp_yXYoFNgTV4ZVspxGlgNlV9r3mE6F5xi_couq2ArZ0xjZVf7GgLxiz-te1d8sA7b55zW9r5lLRaWDGhWMFGFp3l?purpose=fullsize"], // TONER MPC 306 MAGENTA
    "p-mxo7q7lhlp9n": ["img/toner/ricoh/mpc306/mpc306-amarillo.webp", "https://images.openai.com/static-rsc-4/c9i1L7qDdXHw-C7TeIjyxBVttHYYT5EmwmaM4v8SZe97Sx1aTZJhfLKCLpSLGgPjKi9JbNnWP4fGaGdnb3Bk_VJ3yTabgiSyvI7jW3-GVAVs1RjLUJxUQObhUPCHR87qYlwHgyEhJO1bVqaMWolGFIDEkLzLaTl_FJPZszo6uffpbKfY-4nHx1OvdBthnQ-1?purpose=fullsize"], // TONER MPC 306 AMARILLO
    "p-mxo82e65hi4s": ["img/toner/ricoh/mpc6003/mpc6003-negro.webp", "https://images.openai.com/static-rsc-4/W3ptmvszTSuFJscdE3QMtHyfF2CBXdahBfx8DLFdo9Hu7XzwXWptz2b6gBb1blMU7Fe7-DpJbEbifwJIIG19dqIMtzcTqpqh0s_DwfdJsFn6Q_MNuApjTpuZCv5X9P33IFF4fzG3_inihO5trQCt4KMhPxX7biF4m-irmcPWHJMQ8HpV61NU1mjqs7c3z5oE?purpose=fullsize"], // TONER MPC 6003 NEGRO
    "p-mxo85sdtl1uo": ["img/toner/ricoh/mpc6003/mpc6003-cyan.webp", "https://images.openai.com/static-rsc-4/XLhM14086JmTWT4kyk6jMo43703GGFFe2SWS8i2NKEFjzD6zpym-rBw0oLm3uddNwtlOeA3ioUEgdG8fQSnICIbBT6AIwPTc5CQABJ_9rIG9o8Awp_eHXM_exG0WHIyoOxWE5XlDsRrWL8i3a3z0mXrQMhYhwrqzl26dbkiEooBwnXRKwHKIieOBmo2M50zv?purpose=fullsize"], // TONER MPC 6003 CYAN
    "p-mxo89lgr1tgt": ["img/toner/ricoh/mpc6003/mpc6003-magenta.webp", "https://images.openai.com/static-rsc-4/aa3u937LbbyzgPnAWRPiyK1_IxzYNG1LjhnrygihSvBBk8trL9OfhSKqhQy3_J3_aookjM74KNBbqK9F83CvynHQmae0JUaJ3bQdYVEmXpV3kPWttHLSaRAWzRgsyG879xofwBCI45zzUtnOZoijzl3EBorX3h-MuAj-8U4Cz2dYQ2k3nPgIzhBdmSSTaqpG?purpose=fullsize"], // TONER MPC 6003 MAGENTA
    "p-mxo8ftmtpkqb": ["img/toner/ricoh/mpc6003/mpc6003-amarillo.webp", "https://pittoner.com/wp-content/uploads/2019/06/841850-1-1.jpg"], // TONER MPC 6003 AMARILLO
    "p-mxoxsjitig6r": ["img/toner/ricoh/mpc2503/mpc2503-negro.webp", "https://www.copycomservice.com/wp-content/uploads/2026/04/S46e1b6d68ea045eab019e7c7ae10ec2dz.png"], // TONER MPC 2503 NEGRO
    "p-mxoy16pw8px7": ["img/toner/ricoh/mpc2503/mpc2503-magenta.webp", "https://images.openai.com/static-rsc-4/OOGMitGVzdbibOhb4FKCUoYRWXJMvMEy5WWYlVy32E0Lc25WhQNdNUNWIUmgpUgxH7d0YfhoKjVTtOcZEQX1derb2Ob-dDWqWeGcGf3wNSznhFPnoU6oM33i_p5W95MAFAUM3rBZ_ezxi2xAUxeULu-2SBGbIDrb84xSdYFWE8F3qXexgKBGiTWfaNPzhTg9?purpose=fullsize"], // TONER MPC 2503 MAGENTA
    "p-mxozjh7k6ddc": ["img/toner/ricoh/mpc2503/mpc2503-cyan.webp", "https://images.openai.com/static-rsc-4/MT_ou91PRw7DaIjtmj9IXEj0h4yOOyGI_mbUjpByHpENJoahiChwgi8IUJstuWHBvW8qn66EgKnM3Cv0dpTxHVpsJuRQq_7G_wYp3qd4LaaRGu5SgovqqySj_L0qxd__eyoAkwcT4hDdqqHdoX-dk9MQuW7Ekt4xgQcqOvo5W6kTCela8q1F9zvjnd6ienv2?purpose=fullsize"], // TONER MPC 2503 CYAN
    "p-mxozr9a74git": ["img/toner/ricoh/mpc2503/mpc2503-amarillo.webp", "https://www.precisionroller.com/img/G2515.lg.jpg"], // TONER MPC 2503 AMARILLO
    "p-mxp08hmuatzz": ["img/toner/ricoh/mpc3503/mpc3503-negro.webp", "https://images.openai.com/static-rsc-4/Ti3rdIlpFlNzl37PATT4HsC_5phSvyn4fcjGbCh4B26FuruhLqdLnAHIW78X4tKzuCikQ9j3MNZsegWHxaCz3216bQxExU0xZvOpO_ZnOO_uDJCqFd0v0pUUH2NlNvrSK1BBs3D-9gMjEe6QYNJLJsQ37BTtPLzLFS4r4o__wjUCLHoWNJa2giPiZkC5NcfF?purpose=fullsize"], // TONER MPC 3503 NEGRO
    "p-mxp0d8cmleog": ["img/toner/ricoh/mpc3503/mpc3503-cyan.webp", "https://images.openai.com/static-rsc-4/XnkBB6oL1OGaAGWEJ7A2st-wwHK0F9kOCpJ7MVoVrjZVtP3SSelXAwoOPphGrcv8EpeGzOxS6EnPP7UF35tfCWZDqY6w7bbw86N6s4FJaZq5AeCNDg_ElJ02eI_nidRUPYMGF0KJmEvXc0pq5ais9lahVpIG6K7Y74lEeB9ZVQAz06tox6jf-YT9jHjGvEO7?purpose=fullsize"], // TONER MPC 3503 CYAN
    "p-mxp77ukar8u1": ["img/toner/ricoh/mpc3503/mpc3503-magenta.webp", "https://i0.wp.com/lymdigital.pe/wp-content/uploads/2022/08/Toner-Ricoh-841815-Magenta-MP-C3503-Compatible-2-1.jpg?fit=1500%2C1500&ssl=1"], // TONER MPC 3503 MAGENTA
    "p-mxp85cmfot0h": ["img/toner/ricoh/mpc2503/mpc2503-amarillo.webp", "https://www.precisionroller.com/img/G2515.lg.jpg"], // TONER MPC 3503 AMARILLO
    "p-mxp8k5meb6c4": ["img/toner/ricoh/imc300/imc300-negro.webp", "https://www.precisionroller.com/img/G4432.lg.jpg"], // TONER IMC 300 NEGRO
    "p-mxp8ooh924mt": ["img/toner/ricoh/imc300/imc300-cyan.webp", "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSqy-onnRLH5XAhw5WVqiXbFZIhwFyLdquZgT3r721RQxcG962KYl0Dxvmb&s=10"], // TONER IMC 300 CYAN
    "p-mxp8vlssnrlz": ["img/toner/ricoh/imc300/imc300-magenta.webp", "https://images.openai.com/static-rsc-4/6DcYsHG20JdTi9453LxbY6SxUQNEKwcwV3ZKRiC2RRmIUBpsl0ExGtaQ8pgJ83KI4CJ0th9-wp91Oy2ke1Be-7fDkfY_zraJjUaVYZ3SE_g4BiE0Ju-LQFvG4VQwNnbcnwOconJCRMPHKvSWRdR4ciXU0NwogQBhqaO5dBQp_wKSNqoAJxt47MKQ0k3oTHx_?purpose=fullsize"], // TONER IMC 300 MAGENTA
    "p-mxp96tvpnzs1": ["img/toner/ricoh/imc300/imc300-amarillo.webp", "https://images.openai.com/static-rsc-4/_isVDC8QyhnsPGLOBi0lbCwI038_QNJFP8HHsfrR_T29Mr5Z7ecr1De6vXNI2E_7FeIqylSxC_JHVRYJvpBXI__20oIjiOImrgO0O-ItMM1PDSjKdyRmo9EtB98TFQCjz2M2-_QaVofvMLH2A_sR03sbHyqY3-Ect3RgTmD8o4D6nLuXIAaFKz9qkSTGR3RU?purpose=fullsize"], // TONER IMC 300 AMARILLO
    "p-mxqqp46iee6c": ["img/toner/ricoh/imc2500/imc2500-negro.webp", "https://images.openai.com/static-rsc-1/tFw8_H6CXhgsbKiJyJ429U4j6Tj9scVTE-KLX5ss5QEnTSUmKM5kUmWLfRzmF_HJ6yEJ3RJBBKV8R9BOi7LT8LqXwWIqyS1bDEAZkGovfys"], // TONER IMC 2500 NEGRO
    "p-mxr0jmxvz1xg": ["img/toner/ricoh/imc2500/imc2500-cyan.webp", "https://images.openai.com/static-rsc-4/V9dU1kYJQxkb_vr4P-4Ru43CmJTlt7k-2UUq0_Xn8mFUAUzeFgHsVialbonqgffddR7h_n7BvuN3ihAUmJCDtsB2Jq3aaqCGiiS3ZxkTrY36gMxZ1IDsHiv2uwc3iBpNnk6Qe3k7jrOTYzf3Ch0H73sxhJH4T19JAG-ulEX9nLtcPvuPZTaSm52ZKj20khv7?purpose=fullsize"], // TONER IMC 2500
    "p-mxr0znw9v0mf": ["img/toner/ricoh/imc2500/imc2500-magenta.webp", "https://images.openai.com/static-rsc-4/pJdKIf41380R6n9J_NTaVU4_2Q9hT9J1gXUlh9-hsqax9isKV4HEht9EzPbG1uRqRSlYH6Zq9bY7uI2RlGBT7RBXONNYuOdt1bEdyhTwlNMibwrdbE8UdNEWGN6Tgi8qO-vPkbJAFiYdCkIHuQH9oc6_YkVJtOs6aeT0b7r8Wcsjrkc6RU526jUwczMfJifa?purpose=fullsize"], // TONER IMC 2500 MAGENTA
    "p-mxr1aov8j67j": ["img/toner/ricoh/imc2500/imc2500-amarillo.webp", "https://www.precisionroller.com/img/G4157.lg.jpg"], // TONER IMC 2500 AMARILLO
    "p-mxr1hchaahza": ["img/toner/ricoh/imc3000/imc3000-negro.webp", "https://pinks.b-cdn.net/images/_Admin_EnGB/ProductImages/Large/632085d1-9150-489e-b674-940b5850ec3c.jpg"], // TONER IMC 3000
    "p-mxr1rgfukcnm": ["img/toner/ricoh/imc3000/imc3000-cyan.webp", "https://images.openai.com/static-rsc-4/b0iaUiuXHqYOr61FcX9vdOtJFI7CGXmlbpKxSHSHFK25M9iNaC3byaFlwp7i7jiCaFHcgjnskPgfoPYyA5CJnb91Aa0KQTah9KU6YZUvkcdd2-RcRrnKoBDiDkNzl5lFOL-hT_x6gYjyil7jS1ySZgBwVVq8OwnC9bM_EdD79T_y6Jb_NFJCkqTyYFWqGViW?purpose=fullsize"], // TONER IMC 3000 CYAN
    "p-mxr1uvowt3gv": ["img/toner/ricoh/imc3000/imc3000-magenta.webp", "https://images.openai.com/static-rsc-4/3auUjZdtuJtZE1CknVayFXzqPvCh7o4sJ6gBHAaexQdXPLvnnVkZLIqgYkzwfH94nQT7KPDp3V1WmCP-WvH4T9m3Nmdp_UsYNryejXIEc_GjyDxnzH05I8RFAlB3hnRCbfKZLlqzVXhnjDnBEEn9Fu-oTuTBST7uG_okrD-y7XM0GzTVSBfMBZWBmKOw16Pn?purpose=fullsize"], // TONER IMC 3000 MAGENTA
    "p-mxr1ye9grc3j": ["img/toner/ricoh/imc3000/imc3000-amarillo.webp", "https://www.precisionroller.com/img/G4164.lg.jpg"], // TONER IMC 3000 AMARILLO
    "p-mxr2p755p9d1": ["img/toner/ricoh/imc6000/imc6000-negro.webp", "https://images.openai.com/static-rsc-4/eJR15wAWqkbnkMDmkiePbCjHNcYUgIles-drXPCJehZ2PgMYRANHcG1uN8Io6aje6Ju4jcA0OHOaJ7HNymstBk_pNtPys2hs4CQ-aDdhGfRt-5vBqIJTfAvdAm79Bg2tmLmuXhalRRgmXQ5db3WyN-DzbrEjQ9SVbtwcnZW3kfGdL21ZoQwgv3_amri11toH?purpose=fullsize"], // TONER IMC6000 NEGRO
    "p-mxr2u90szsnj": ["img/toner/ricoh/imc6000/imc6000-cyan.webp", "https://images.openai.com/static-rsc-4/avzvamYPQpRBEthq_b_uSSdVJYhRdiAdQcJkDgBRHBC7R4Rnhqj7MFfyI5qJXn5tGtk6SxzeDA2ABtKTI8bsd0p4iU3g_oijeyNo1PQQ2aFoPff_a07nKFk93ZhEGjJSxT2vrefqZ0YjZcv3R9ulR5f8gyrCiV0We4noKKmiRSt46tYz2iJ3pbXKd31sYQ3C?purpose=fullsize"], // TONER IMC6000 CYAN
    "p-mxr2x5zctnh0": ["img/toner/ricoh/imc6000/imc6000-magenta.webp", "https://images.openai.com/static-rsc-4/Ne8iRgCiNpOP5pwW9FP3pnF_aSZr7ANbWjt0d9M-W_-wewIkPXnOlMLCw_bN1oW3wfVRjyzaddVN4jD51FZ3N6WvLMH00G1q2QBTABIIHsyD6L7nkFOhFCZgsgowsKN-AGngx8VDDHYcmwbXmGyJhZTRJvSkBb2NM-JMfq66RglzG5ul5aQyREdbJUKMAySw?purpose=fullsize"], // TONER IMC6000 MAGENTA
    "p-mxr2zc2u1yeo": ["img/toner/ricoh/imc6000/imc6000-amarillo.webp", "https://www.delcon.com.pe/wp-content/uploads/toner-ricoh-im-c4510-im-c6010-842543-color-amarillo.webp"], // TONER IMC6000 AMARILLO
    "p-mxr3t0k56ptt": ["img/toner/canon/gpr55/gpr55-negro.webp", "https://images.openai.com/static-rsc-4/vgFlsxw8y7mlGH5MqAFv6CY3i8wGMEppddutzddrkAygzf0JK-anlT3EUjxTh6V2fDgBoD4S5GJ-Xz1t0kc5ox6IH_5Kq75U3EMus6GRHA7G--Ev3vE-GLjlBoSpSpsI5uOWXDnwfaw13MtNIEsZk-Wc4LGRqyI98WSavAetZQRCiPJ3NSQWIaUt98GM3V-k?purpose=fullsize"], // TONER GPR55 NEGRO
    "p-mxr57rothjlw": ["img/toner/canon/gpr55/gpr55-cyan.webp", "https://images.openai.com/static-rsc-4/qgPm8TVvAh9Fzp9JqRvqIPclHofYAeAVyIoHvH_dYQ__M74LjWZ-vxynK6O8MAauFjetaRQEOzXhnfktTUudLZm1u0b9fu4W70PFvvV-xKVhGgs49wGihigxLcdk5ThqadrMXTBnBuw8E8xS5Lu7vIazk5Rmx2f-RTaboh-g1vtJR0VyWOsh8FC58qftxD4h?purpose=fullsize"], // TONER GPR55 CYAN
    "p-mxr5ec3nygbx": ["img/toner/canon/gpr55/gpr55-magenta.webp", "https://images.openai.com/static-rsc-4/a6A9H7d11V9ojLewtnRNxFllBYHcWr8Dm0EozcJQbGUMAjJSoJswnpmhaBM9qEF2no3sBtziswsMEanXkxO_vAckuYyR5yi7LXllD1AqEVcHaX7ZfAH2tNboGxU5YnIrdNX0sbtiw3wUBKl50KN41derR_4F_ZGQW5Ca6xLAHRUcNH5YYUx0-68FE90eLsNJ?purpose=fullsize"], // TONER GPR55 MAGENTA
    "p-mxr5fsw4w2t1": ["img/toner/canon/gpr55/gpr55-amarillo.webp", "https://images.openai.com/static-rsc-4/FYizuvbt0nRBRur3qtwXyVEMft6y3BJo2LfqN0DBa5sKy1KEUJ4t9Q2WynNRCCkR7fTsIujPngIJMsPRkS33Mzq7QR1Ss2s5dT729AtdVbcRNnRkltMFDNeITttPTXUU-7pSCrn5w8bvNPv4IdEwQT2p8jnQQu7j70vzb_LenKw?purpose=inline"], // TONER GPR55 AMARILLO
    "p-plt-hp-t650-a0": ["img/plotter/hp/designjet-t650.webp", "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQrx-ScPYfez_XcerLcyhr-33tMg40Zc7lvJe1rqPKtJSw5srOqMUtMfWH0&s=10"], // PLOTTER HP T650
    "p-plt-hp-t1700-160gb": ["img/plotter/hp/designjet-t1700.webp", "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQlhWPPxdu3Q7KFj_f6P2A-If2eh2V22T6BqpzvwQBQLA&s=10"], // PLOTTER HP T1700 160 GB
    "p-plt-hp-t1700-500gb": ["img/plotter/hp/designjet-t1700.webp", "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQlhWPPxdu3Q7KFj_f6P2A-If2eh2V22T6BqpzvwQBQLA&s=10"], // PLOTTER HP T1700 500 GB
    "p-plt-hp-t830-a1": ["img/plotter/hp/designjet-t830-24.webp", "https://pe-media.hptiendaenlinea.com/catalog/product/F/9/F9A28D-1_T1679074428.png"], // PLOTTER HP T830 A1 24"
    "p-plt-hp-t830-a0": ["img/plotter/hp/designjet-t830-36.webp", "https://mx-media.hptiendaenlinea.com/catalog/product/cache/b3b166914d87ce343d4dc5ec5117b502/F/9/F9A30D-1_T1679661283.png"], // PLOTTER HP T830 A0 36"
    "p-plt-hp-t2500-a0": ["img/plotter/hp/designjet-t2500.webp", "https://www.abdofficesolutions.com/cdn/shop/products/HP_DesignJet_T2500.jpg?v=1724363510"], // PLOTTER HP T2500
    "p-plt-hp-t930-a0": ["img/plotter/hp/designjet-t930.webp", "https://www.zaga.com.pe/wp-content/uploads/zaga_plotters_12-HP-DesignJet-T-3500-430x430.jpg"], // PLOTTER HP T930
    "p-plt-hp-t2600-a0": ["img/plotter/hp/designjet-t2600.webp", "https://www.tiendadecomputoperu.com/images/T2600.jpg"], // PLOTTER HP T2600
  };
  // Fotos adicionales: enlace antiguo → ruta nueva en img/ (en cualquier producto).
  const GALERIA = {
    "https://www.amatteroffax.com/assets/images/defaultproducts/L082-032.png": "img/plotter/hp/designjet-t2530-2.webp", // HP DesignJet T2530
    "https://www.perfectcolours.com/assets/components/phpthumbof/cache/T2500_Usability_Front_Panel_01.f7fec8a01989ec871c36bd06dee786da.webp": "img/plotter/hp/designjet-t2530-3.webp", // HP DesignJet T2530
  };

  // Fotos traídas con «npm run traer-imagenes» (js/migrar-imagenes-datos.js).
  const nuevas = window.GRINSER_IMAGENES_MIGRAR || {};
  Object.assign(IMAGENES, nuevas.principales);
  Object.assign(GALERIA, nuevas.galeria);

  const mainPending = (p) => IMAGENES[p.id] && p.imagen === IMAGENES[p.id][1];
  const galleryPending = (p) => (Array.isArray(p.imagenes) ? p.imagenes : []).filter((url) => GALERIA[url]).length;
  const pendientes = (products) => products.filter((p) => mainPending(p) || galleryPending(p));
  /** Cantidad de imágenes (principales y adicionales) que siguen enlazadas desde otras webs. */
  const imageCount = (products) => products.reduce((sum, p) => sum + (mainPending(p) ? 1 : 0) + galleryPending(p), 0);

  function renderButton() {
    const actions = document.querySelector('#tab-productos .toolbar-actions');
    if (!actions || !GR.adminCatalog) return;
    const count = imageCount(GR.adminCatalog.products());
    let button = document.getElementById('p-local-images');
    if (!count) { button?.remove(); return; }
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.id = 'p-local-images';
      button.title = 'Cambia los enlaces a otras webs por las copias en WebP guardadas en la carpeta img/ del sitio';
      button.addEventListener('click', migrate);
      actions.prepend(button);
    }
    button.innerHTML = `${GR.icon('image', 16)} Pasar ${count} imágenes a img/`;
  }

  async function migrate() {
    const button = document.getElementById('p-local-images');
    if (!GR.adminCatalog.canEdit()) return GR.toast('No hay conexión con Google Sheets. Recarga el panel e inténtalo de nuevo.', 'error');
    const products = GR.adminCatalog.products();
    const count = imageCount(products);
    if (!count || !window.confirm(`Se cambiarán ${count} imágenes de ${pendientes(products).length} productos por su copia en WebP de la carpeta img/. ¿Continuar?`)) return;
    button.disabled = true;
    try {
      const next = products.map((p) => (pendientes([p]).length ? {
        ...p,
        imagen: mainPending(p) ? IMAGENES[p.id][0] : p.imagen,
        imagenes: Array.isArray(p.imagenes) ? p.imagenes.map((url) => GALERIA[url] || url) : p.imagenes,
      } : p));
      await GR.adminCatalog.save(next);
      GR.toast(`Listo: ${count} imágenes ahora se cargan desde img/.`);
    } catch (error) {
      GR.toast(`No se pudieron guardar los cambios: ${error.message}`, 'error');
    } finally {
      button.disabled = false;
      renderButton();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    GR.dataReady.then(() => {
      renderButton();
      // El panel termina de cargar el catálogo de Sheets un momento después.
      let tries = 0;
      const timer = setInterval(() => { renderButton(); if (++tries >= 10) clearInterval(timer); }, 1000);
    });
  });
})();
