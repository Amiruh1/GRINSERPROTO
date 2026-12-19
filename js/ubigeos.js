'use strict';
// Grinser · ubigeos del Perú (códigos INEI, los que usa SUNAT): departamento, provincia y distrito.
// GR.ubigeos.detectar(direccion) deduce el ubigeo del final de una dirección;
// GR.ubigeos.enlazar({...}) conecta las tres listas con la casilla del ubigeo.
(function () {
  const GR = window.GR;
  // 'código + departamento': ['código + provincia|código + distrito;código + distrito…']
  const DATA = {
"01Amazonas": [
"01Chachapoyas|01Chachapoyas;02Asunción;03Balsas;04Cheto;05Chiliquin;06Chuquibamba;07Granada;08Huancas;09La Jalca;10Leimebamba;11Levanto;12Magdalena;13Mariscal Castilla;14Molinopampa;15Montevideo;16Olleros;17Quinjalca;18San Francisco de Daguas;19San Isidro de Maino;20Soloco;21Sonche",
"02Bagua|01Bagua;02Aramango;03Copallin;04El Parco;05Imaza;06La Peca",
"03Bongará|01Jumbilla;02Chisquilla;03Churuja;04Corosha;05Cuispes;06Florida;07Jazan;08Recta;09San Carlos;10Shipasbamba;11Valera;12Yambrasbamba",
"04Condorcanqui|01Nieva;02El Cenepa;03Río Santiago",
"05Luya|01Lamud;02Camporredondo;03Cocabamba;04Colcamar;05Conila;06Inguilpata;07Longuita;08Lonya Chico;09Luya;10Luya Viejo;11María;12Ocalli;13Ocumal;14Pisuquia;15Providencia;16San Cristóbal;17San Francisco de Yeso;18San Jerónimo;19San Juan de Lopecancha;20Santa Catalina;21Santo Tomas;22Tingo;23Trita",
"06Rodríguez de Mendoza|01San Nicolás;02Chirimoto;03Cochamal;04Huambo;05Limabamba;06Longar;07Mariscal Benavides;08Milpuc;09Omia;10Santa Rosa;11Totora;12Vista Alegre",
"07Utcubamba|01Bagua Grande;02Cajaruro;03Cumba;04El Milagro;05Jamalca;06Lonya Grande;07Yamon",
    ],
"02Áncash": [
"01Huaraz|01Huaraz;02Cochabamba;03Colcabamba;04Huanchay;05Independencia;06Jangas;07La Libertad;08Olleros;09Pampas Grande;10Pariacoto;11Pira;12Tarica",
"02Aija|01Aija;02Coris;03Huacllan;04La Merced;05Succha",
"03Antonio Raymondi|01Llamellin;02Aczo;03Chaccho;04Chingas;05Mirgas;06San Juan de Rontoy",
"04Asunción|01Chacas;02Acochaca",
"05Bolognesi|01Chiquian;02Abelardo Pardo Lezameta;03Antonio Raymondi;04Aquia;05Cajacay;06Canis;07Colquioc;08Huallanca;09Huasta;10Huayllacayan;11La Primavera;12Mangas;13Pacllon;14San Miguel de Corpanqui;15Ticllos",
"06Carhuaz|01Carhuaz;02Acopampa;03Amashca;04Anta;05Ataquero;06Marcara;07Pariahuanca;08San Miguel de Aco;09Shilla;10Tinco;11Yungar",
"07Carlos Fermín Fitzcarrald|01San Luis;02San Nicolás;03Yauya",
"08Casma|01Casma;02Buena Vista Alta;03Comandante Noel;04Yautan",
"09Corongo|01Corongo;02Aco;03Bambas;04Cusca;05La Pampa;06Yanac;07Yupan",
"10Huari|01Huari;02Anra;03Cajay;04Chavin de Huantar;05Huacachi;06Huacchis;07Huachis;08Huantar;09Masin;10Paucas;11Ponto;12Rahuapampa;13Rapayan;14San Marcos;15San Pedro de Chana;16Uco",
"11Huarmey|01Huarmey;02Cochapeti;03Culebras;04Huayan;05Malvas",
"12Huaylas|01Caraz;02Huallanca;03Huata;04Huaylas;05Mato;06Pamparomas;07Pueblo Libre;08Santa Cruz;09Santo Toribio;10Yuracmarca",
"13Mariscal Luzuriaga|01Piscobamba;02Casca;03Eleazar Guzmán Barron;04Fidel Olivas Escudero;05Llama;06Llumpa;07Lucma;08Musga",
"14Ocros|01Ocros;02Acas;03Cajamarquilla;04Carhuapampa;05Cochas;06Congas;07Llipa;08San Cristóbal de Rajan;09San Pedro;10Santiago de Chilcas",
"15Pallasca|01Cabana;02Bolognesi;03Conchucos;04Huacaschuque;05Huandoval;06Lacabamba;07Llapo;08Pallasca;09Pampas;10Santa Rosa;11Tauca",
"16Pomabamba|01Pomabamba;02Huayllan;03Parobamba;04Quinuabamba",
"17Recuay|01Recuay;02Catac;03Cotaparaco;04Huayllapampa;05Llacllin;06Marca;07Pampas Chico;08Pararin;09Tapacocha;10Ticapampa",
"18Santa|01Chimbote;02Cáceres del Perú;03Coishco;04Macate;05Moro;06Nepeña;07Samanco;08Santa;09Nuevo Chimbote",
"19Sihuas|01Sihuas;02Acobamba;03Alfonso Ugarte;04Cashapampa;05Chingalpo;06Huayllabamba;07Quiches;08Ragash;09San Juan;10Sicsibamba",
"20Yungay|01Yungay;02Cascapara;03Mancos;04Matacoto;05Quillo;06Ranrahirca;07Shupluy;08Yanama",
    ],
"03Apurímac": [
"01Abancay|01Abancay;02Chacoche;03Circa;04Curahuasi;05Huanipaca;06Lambrama;07Pichirhua;08San Pedro de Cachora;09Tamburco",
"02Andahuaylas|01Andahuaylas;02Andarapa;03Chiara;04Huancarama;05Huancaray;06Huayana;07Kishuara;08Pacobamba;09Pacucha;10Pampachiri;11Pomacocha;12San Antonio de Cachi;13San Jerónimo;14San Miguel de Chaccrampa;15Santa María de Chicmo;16Talavera;17Tumay Huaraca;18Turpo;19Kaquiabamba;20José María Arguedas",
"03Antabamba|01Antabamba;02El Oro;03Huaquirca;04Juan Espinoza Medrano;05Oropesa;06Pachaconas;07Sabaino",
"04Aymaraes|01Chalhuanca;02Capaya;03Caraybamba;04Chapimarca;05Colcabamba;06Cotaruse;07Ihuayllo;08Justo Apu Sahuaraura;09Lucre;10Pocohuanca;11San Juan de Chacña;12Sañayca;13Soraya;14Tapairihua;15Tintay;16Toraya;17Yanaca",
"05Cotabambas|01Tambobamba;02Cotabambas;03Coyllurqui;04Haquira;05Mara;06Challhuahuacho",
"06Chincheros|01Chincheros;02Anco_Huallo;03Cocharcas;04Huaccana;05Ocobamba;06Ongoy;07Uranmarca;08Ranracancha;09Rocchacc;10El Porvenir;11Los Chankas;12Ahuayro",
"07Grau|01Chuquibambilla;02Curpahuasi;03Gamarra;04Huayllati;05Mamara;06Micaela Bastidas;07Pataypampa;08Progreso;09San Antonio;10Santa Rosa;11Turpay;12Vilcabamba;13Virundo;14Curasco",
    ],
"04Arequipa": [
"01Arequipa|01Arequipa;02Alto Selva Alegre;03Cayma;04Cerro Colorado;05Characato;06Chiguata;07Jacobo Hunter;08La Joya;09Mariano Melgar;10Miraflores;11Mollebaya;12Paucarpata;13Pocsi;14Polobaya;15Quequeña;16Sabandia;17Sachaca;18San Juan de Siguas;19San Juan de Tarucani;20Santa Isabel de Siguas;21Santa Rita de Siguas;22Socabaya;23Tiabaya;24Uchumayo;25Vitor;26Yanahuara;27Yarabamba;28Yura;29José Luis Bustamante Y Rivero",
"02Camaná|01Camaná;02José María Quimper;03Mariano Nicolás Valcárcel;04Mariscal Cáceres;05Nicolás de Pierola;06Ocoña;07Quilca;08Samuel Pastor",
"03Caravelí|01Caravelí;02Acarí;03Atico;04Atiquipa;05Bella Unión;06Cahuacho;07Chala;08Chaparra;09Huanuhuanu;10Jaqui;11Lomas;12Quicacha;13Yauca",
"04Castilla|01Aplao;02Andagua;03Ayo;04Chachas;05Chilcaymarca;06Choco;07Huancarqui;08Machaguay;09Orcopampa;10Pampacolca;11Tipan;12Uñon;13Uraca;14Viraco",
"05Caylloma|01Chivay;02Achoma;03Cabanaconde;04Callalli;05Caylloma;06Coporaque;07Huambo;08Huanca;09Ichupampa;10Lari;11Lluta;12Maca;13Madrigal;14San Antonio de Chuca;15Sibayo;16Tapay;17Tisco;18Tuti;19Yanque;20Majes",
"06Condesuyos|01Chuquibamba;02Andaray;03Cayarani;04Chichas;05Iray;06Río Grande;07Salamanca;08Yanaquihua",
"07Islay|01Mollendo;02Cocachacra;03Dean Valdivia;04Islay;05Mejia;06Punta de Bombón",
"08La Uniòn|01Cotahuasi;02Alca;03Charcana;04Huaynacotas;05Pampamarca;06Puyca;07Quechualla;08Sayla;09Tauria;10Tomepampa;11Toro",
    ],
"05Ayacucho": [
"01Huamanga|01Ayacucho;02Acocro;03Acos Vinchos;04Carmen Alto;05Chiara;06Ocros;07Pacaycasa;08Quinua;09San José de Ticllas;10San Juan Bautista;11Santiago de Pischa;12Socos;13Tambillo;14Vinchos;15Jesús Nazareno;16Andrés Avelino Cáceres Dorregaray",
"02Cangallo|01Cangallo;02Chuschi;03Los Morochucos;04María Parado de Bellido;05Paras;06Totos",
"03Huanca Sancos|01Sancos;02Carapo;03Sacsamarca;04Santiago de Lucanamarca",
"04Huanta|01Huanta;02Ayahuanco;03Huamanguilla;04Iguain;05Luricocha;06Santillana;07Sivia;08Llochegua;09Canayre;10Uchuraccay;11Pucacolpa;12Chaca;13Putis",
"05La Mar|01San Miguel;02Anco;03Ayna;04Chilcas;05Chungui;06Luis Carranza;07Santa Rosa;08Tambo;09Samugari;10Anchihuay;11Oronccoy;12Union Progreso;13Rio Magdalena;14Ninabamba;15Patibamba",
"06Lucanas|01Puquio;02Aucara;03Cabana;04Carmen Salcedo;05Chaviña;06Chipao;07Huac-Huas;08Laramate;09Leoncio Prado;10Llauta;11Lucanas;12Ocaña;13Otoca;14Saisa;15San Cristóbal;16San Juan;17San Pedro;18San Pedro de Palco;19Sancos;20Santa Ana de Huaycahuacho;21Santa Lucia",
"07Parinacochas|01Coracora;02Chumpi;03Coronel Castañeda;04Pacapausa;05Pullo;06Puyusca;07San Francisco de Ravacayco;08Upahuacho",
"08Pàucar del Sara Sara|01Pausa;02Colta;03Corculla;04Lampa;05Marcabamba;06Oyolo;07Pararca;08San Javier de Alpabamba;09San José de Ushua;10Sara Sara",
"09Sucre|01Querobamba;02Belén;03Chalcos;04Chilcayoc;05Huacaña;06Morcolla;07Paico;08San Pedro de Larcay;09San Salvador de Quije;10Santiago de Paucaray;11Soras",
"10Víctor Fajardo|01Huancapi;02Alcamenca;03Apongo;04Asquipata;05Canaria;06Cayara;07Colca;08Huamanquiquia;09Huancaraylla;10Hualla;11Sarhua;12Vilcanchos",
"11Vilcas Huamán|01Vilcas Huaman;02Accomarca;03Carhuanca;04Concepción;05Huambalpa;06Independencia;07Saurama;08Vischongo",
    ],
"06Cajamarca": [
"01Cajamarca|01Cajamarca;02Asunción;03Chetilla;04Cospan;05Encañada;06Jesús;07Llacanora;08Los Baños del Inca;09Magdalena;10Matara;11Namora;12San Juan",
"02Cajabamba|01Cajabamba;02Cachachi;03Condebamba;04Sitacocha",
"03Celendín|01Celendín;02Chumuch;03Cortegana;04Huasmin;05Jorge Chávez;06José Gálvez;07Miguel Iglesias;08Oxamarca;09Sorochuco;10Sucre;11Utco;12La Libertad de Pallan",
"04Chota|01Chota;02Anguia;03Chadin;04Chiguirip;05Chimban;06Choropampa;07Cochabamba;08Conchan;09Huambos;10Lajas;11Llama;12Miracosta;13Paccha;14Pion;15Querocoto;16San Juan de Licupis;17Tacabamba;18Tocmoche;19Chalamarca",
"05Contumazá|01Contumaza;02Chilete;03Cupisnique;04Guzmango;05San Benito;06Santa Cruz de Toledo;07Tantarica;08Yonan",
"06Cutervo|01Cutervo;02Callayuc;03Choros;04Cujillo;05La Ramada;06Pimpingos;07Querocotillo;08San Andrés de Cutervo;09San Juan de Cutervo;10San Luis de Lucma;11Santa Cruz;12Santo Domingo de la Capilla;13Santo Tomas;14Socota;15Toribio Casanova",
"07Hualgayoc|01Bambamarca;02Chugur;03Hualgayoc",
"08Jaén|01Jaén;02Bellavista;03Chontali;04Colasay;05Huabal;06Las Pirias;07Pomahuaca;08Pucara;09Sallique;10San Felipe;11San José del Alto;12Santa Rosa",
"09San Ignacio|01San Ignacio;02Chirinos;03Huarango;04La Coipa;05Namballe;06San José de Lourdes;07Tabaconas",
"10San Marcos|01Pedro Gálvez;02Chancay;03Eduardo Villanueva;04Gregorio Pita;05Ichocan;06José Manuel Quiroz;07José Sabogal",
"11San Miguel|01San Miguel;02Bolívar;03Calquis;04Catilluc;05El Prado;06La Florida;07Llapa;08Nanchoc;09Niepos;10San Gregorio;11San Silvestre de Cochan;12Tongod;13Unión Agua Blanca",
"12San Pablo|01San Pablo;02San Bernardino;03San Luis;04Tumbaden",
"13Santa Cruz|01Santa Cruz;02Andabamba;03Catache;04Chancaybaños;05La Esperanza;06Ninabamba;07Pulan;08Saucepampa;09Sexi;10Uticyacu;11Yauyucan",
    ],
"07Callao": [
"01Callao|01Callao;02Bellavista;03Carmen de la Legua Reynoso;04La Perla;05La Punta;06Ventanilla;07Mi Perú",
    ],
"08Cusco": [
"01Cusco|01Cusco;02Ccorca;03Poroy;04San Jerónimo;05San Sebastian;06Santiago;07Saylla;08Wanchaq",
"02Acomayo|01Acomayo;02Acopia;03Acos;04Mosoc Llacta;05Pomacanchi;06Rondocan;07Sangarara",
"03Anta|01Anta;02Ancahuasi;03Cachimayo;04Chinchaypujio;05Huarocondo;06Limatambo;07Mollepata;08Pucyura;09Zurite",
"04Calca|01Calca;02Coya;03Lamay;04Lares;05Pisac;06San Salvador;07Taray;08Yanatile",
"05Canas|01Yanaoca;02Checca;03Kunturkanki;04Langui;05Layo;06Pampamarca;07Quehue;08Tupac Amaru",
"06Canchis|01Sicuani;02Checacupe;03Combapata;04Marangani;05Pitumarca;06San Pablo;07San Pedro;08Tinta",
"07Chumbivilcas|01Santo Tomas;02Capacmarca;03Chamaca;04Colquemarca;05Livitaca;06Llusco;07Quiñota;08Velille",
"08Espinar|01Espinar;02Condoroma;03Coporaque;04Ocoruro;05Pallpata;06Pichigua;07Suyckutambo;08Alto Pichigua",
"09La Convención|01Santa Ana;02Echarate;03Huayopata;04Maranura;05Ocobamba;06Quellouno;07Kimbiri;08Santa Teresa;09Vilcabamba;10Pichari;11Inkawasi;12Villa Virgen;13Villa Kintiarina;14Megantoni;15Kumpirushiato;16Cielo Punco;17Manitea;18Union Asháninka",
"10Paruro|01Paruro;02Accha;03Ccapi;04Colcha;05Huanoquite;06Omacha;07Paccaritambo;08Pillpinto;09Yaurisque",
"11Paucartambo|01Paucartambo;02Caicay;03Challabamba;04Colquepata;05Huancarani;06Kosñipata",
"12Quispicanchi|01Urcos;02Andahuaylillas;03Camanti;04Ccarhuayo;05Ccatca;06Cusipata;07Huaro;08Lucre;09Marcapata;10Ocongate;11Oropesa;12Quiquijana",
"13Urubamba|01Urubamba;02Chinchero;03Huayllabamba;04Machupicchu;05Maras;06Ollantaytambo;07Yucay",
    ],
"09Huancavelica": [
"01Huancavelica|01Huancavelica;02Acobambilla;03Acoria;04Conayca;05Cuenca;06Huachocolpa;07Huayllahuara;08Izcuchaca;09Laria;10Manta;11Mariscal Cáceres;12Moya;13Nuevo Occoro;14Palca;15Pilchaca;16Vilca;17Yauli;18Ascensión;19Huando",
"02Acobamba|01Acobamba;02Andabamba;03Anta;04Caja;05Marcas;06Paucara;07Pomacocha;08Rosario",
"03Angaraes|01Lircay;02Anchonga;03Callanmarca;04Ccochaccasa;05Chincho;06Congalla;07Huanca-Huanca;08Huayllay Grande;09Julcamarca;10San Antonio de Antaparco;11Santo Tomas de Pata;12Secclla",
"04Castrovirreyna|01Castrovirreyna;02Arma;03Aurahua;04Capillas;05Chupamarca;06Cocas;07Huachos;08Huamatambo;09Mollepampa;10San Juan;11Santa Ana;12Tantara;13Ticrapo",
"05Churcampa|01Churcampa;02Anco;03Chinchihuasi;04El Carmen;05La Merced;06Locroja;07Paucarbamba;08San Miguel de Mayocc;09San Pedro de Coris;10Pachamarca;11Cosme",
"06Huaytará|01Huaytara;02Ayavi;03Córdova;04Huayacundo Arma;05Laramarca;06Ocoyo;07Pilpichaca;08Querco;09Quito-Arma;10San Antonio de Cusicancha;11San Francisco de Sangayaico;12San Isidro;13Santiago de Chocorvos;14Santiago de Quirahuara;15Santo Domingo de Capillas;16Tambo",
"07Tayacaja|01Pampas;02Acostambo;03Acraquia;04Ahuaycha;05Colcabamba;06Daniel Hernández;07Huachocolpa;09Huaribamba;10Ñahuimpuquio;11Pazos;13Quishuar;14Salcabamba;15Salcahuasi;16San Marcos de Rocchac;17Surcubamba;18Tintay Puncu;19Quichuas;20Andaymarca;21Roble;22Pichos;23Santiago de Tucuma;24Lambras;25Cochabamba",
    ],
"10Huánuco": [
"01Huánuco|01Huanuco;02Amarilis;03Chinchao;04Churubamba;05Margos;06Quisqui (Kichki);07San Francisco de Cayran;08San Pedro de Chaulan;09Santa María del Valle;10Yarumayo;11Pillco Marca;12Yacus;13San Pablo de Pillao",
"02Ambo|01Ambo;02Cayna;03Colpas;04Conchamarca;05Huacar;06San Francisco;07San Rafael;08Tomay Kichwa",
"03Dos de Mayo|01La Unión;07Chuquis;11Marías;13Pachas;16Quivilla;17Ripan;21Shunqui;22Sillapata;23Yanas",
"04Huacaybamba|01Huacaybamba;02Canchabamba;03Cochabamba;04Pinra",
"05Huamalíes|01Llata;02Arancay;03Chavín de Pariarca;04Jacas Grande;05Jircan;06Miraflores;07Monzón;08Punchao;09Puños;10Singa;11Tantamayo",
"06Leoncio Prado|01Rupa-Rupa;02Daniel Alomía Robles;03Hermílio Valdizan;04José Crespo y Castillo;05Luyando;06Mariano Damaso Beraun;07Pucayacu;08Castillo Grande;09Pueblo Nuevo;10Santo Domingo de Anda",
"07Marañón|01Huacrachuco;02Cholon;03San Buenaventura;04La Morada;05Santa Rosa de Alto Yanajanca",
"08Pachitea|01Panao;02Chaglla;03Molino;04Umari",
"09Puerto Inca|01Puerto Inca;02Codo del Pozuzo;03Honoria;04Tournavista;05Yuyapichis",
"10Lauricocha|01Jesús;02Baños;03Jivia;04Queropalca;05Rondos;06San Francisco de Asís;07San Miguel de Cauri",
"11Yarowilca|01Chavinillo;02Cahuac;03Chacabamba;04Aparicio Pomares;05Jacas Chico;06Obas;07Pampamarca;08Choras",
    ],
"11Ica": [
"01Ica|01Ica;02La Tinguiña;03Los Aquijes;04Ocucaje;05Pachacutec;06Parcona;07Pueblo Nuevo;08Salas;09San José de Los Molinos;10San Juan Bautista;11Santiago;12Subtanjalla;13Tate;14Yauca del Rosario",
"02Chincha|01Chincha Alta;02Alto Laran;03Chavin;04Chincha Baja;05El Carmen;06Grocio Prado;07Pueblo Nuevo;08San Juan de Yanac;09San Pedro de Huacarpana;10Sunampe;11Tambo de Mora",
"03Nasca|01Nasca;02Changuillo;03El Ingenio;04Marcona;05Vista Alegre",
"04Palpa|01Palpa;02Llipata;03Río Grande;04Santa Cruz;05Tibillo",
"05Pisco|01Pisco;02Huancano;03Humay;04Independencia;05Paracas;06San Andrés;07San Clemente;08Tupac Amaru Inca",
    ],
"12Junín": [
"01Huancayo|01Huancayo;04Carhuacallanga;05Chacapampa;06Chicche;07Chilca;08Chongos Alto;11Chupuro;12Colca;13Cullhuas;14El Tambo;16Huacrapuquio;17Hualhuas;19Huancan;20Huasicancha;21Huayucachi;22Ingenio;24Pariahuanca;25Pilcomayo;26Pucara;27Quichuay;28Quilcas;29San Agustín;30San Jerónimo de Tunan;32Saño;33Sapallanga;34Sicaya;35Santo Domingo de Acobamba;36Viques",
"02Concepción|01Concepción;02Aco;03Andamarca;04Chambara;05Cochas;06Comas;07Heroínas Toledo;08Manzanares;09Mariscal Castilla;10Matahuasi;11Mito;12Nueve de Julio;13Orcotuna;14San José de Quero;15Santa Rosa de Ocopa",
"03Chanchamayo|01Chanchamayo;02Perene;03Pichanaqui;04San Luis de Shuaro;05San Ramón;06Vitoc",
"04Jauja|01Jauja;02Acolla;03Apata;04Ataura;05Canchayllo;06Curicaca;07El Mantaro;08Huamali;09Huaripampa;10Huertas;11Janjaillo;12Julcán;13Leonor Ordóñez;14Llocllapampa;15Marco;16Masma;17Masma Chicche;18Molinos;19Monobamba;20Muqui;21Muquiyauyo;22Paca;23Paccha;24Pancan;25Parco;26Pomacancha;27Ricran;28San Lorenzo;29San Pedro de Chunan;30Sausa;31Sincos;32Tunan Marca;33Yauli;34Yauyos",
"05Junín|01Junin;02Carhuamayo;03Ondores;04Ulcumayo",
"06Satipo|01Satipo;02Coviriali;03Llaylla;04Mazamari;05Pampa Hermosa;06Pangoa;07Río Negro;08Río Tambo;09Vizcatan del Ene",
"07Tarma|01Tarma;02Acobamba;03Huaricolca;04Huasahuasi;05La Unión;06Palca;07Palcamayo;08San Pedro de Cajas;09Tapo",
"08Yauli|01La Oroya;02Chacapalpa;03Huay-Huay;04Marcapomacocha;05Morococha;06Paccha;07Santa Bárbara de Carhuacayan;08Santa Rosa de Sacco;09Suitucancha;10Yauli",
"09Chupaca|01Chupaca;02Ahuac;03Chongos Bajo;04Huachac;05Huamancaca Chico;06San Juan de Iscos;07San Juan de Jarpa;08Tres de Diciembre;09Yanacancha",
    ],
"13La Libertad": [
"01Trujillo|01Trujillo;02El Porvenir;03Florencia de Mora;04Huanchaco;05La Esperanza;06Laredo;07Moche;08Poroto;09Salaverry;10Simbal;11Victor Larco Herrera",
"02Ascope|01Ascope;02Chicama;03Chocope;04Magdalena de Cao;05Paijan;06Rázuri;07Santiago de Cao;08Casa Grande",
"03Bolívar|01Bolívar;02Bambamarca;03Condormarca;04Longotea;05Uchumarca;06Ucuncha",
"04Chepén|01Chepen;02Pacanga;03Pueblo Nuevo",
"05Julcán|01Julcan;02Calamarca;03Carabamba;04Huaso",
"06Otuzco|01Otuzco;02Agallpampa;04Charat;05Huaranchal;06La Cuesta;08Mache;10Paranday;11Salpo;13Sinsicap;14Usquil",
"07Pacasmayo|01San Pedro de Lloc;02Guadalupe;03Jequetepeque;04Pacasmayo;05San José",
"08Pataz|01Tayabamba;02Buldibuyo;03Chillia;04Huancaspata;05Huaylillas;06Huayo;07Ongon;08Parcoy;09Pataz;10Pias;11Santiago de Challas;12Taurija;13Urpay",
"09Sánchez Carrión|01Huamachuco;02Chugay;03Cochorco;04Curgos;05Marcabal;06Sanagoran;07Sarin;08Sartimbamba",
"10Santiago de Chuco|01Santiago de Chuco;02Angasmarca;03Cachicadan;04Mollebamba;05Mollepata;06Quiruvilca;07Santa Cruz de Chuca;08Sitabamba",
"11Gran Chimú|01Cascas;02Lucma;03Marmot;04Sayapullo",
"12Virú|01Viru;02Chao;03Guadalupito",
    ],
"14Lambayeque": [
"01Chiclayo|01Chiclayo;02Chongoyape;03Eten;04Eten Puerto;05José Leonardo Ortiz;06La Victoria;07Lagunas;08Monsefu;09Nueva Arica;10Oyotun;11Picsi;12Pimentel;13Reque;14Santa Rosa;15Saña;16Cayalti;17Patapo;18Pomalca;19Pucala;20Tuman",
"02Ferreñafe|01Ferreñafe;02Cañaris;03Incahuasi;04Manuel Antonio Mesones Muro;05Pitipo;06Pueblo Nuevo",
"03Lambayeque|01Lambayeque;02Chochope;03Illimo;04Jayanca;05Mochumi;06Morrope;07Motupe;08Olmos;09Pacora;10Salas;11San José;12Tucume",
    ],
"15Lima": [
"01Lima|01Lima;02Ancón;03Ate;04Barranco;05Breña;06Carabayllo;07Chaclacayo;08Chorrillos;09Cieneguilla;10Comas;11El Agustino;12Independencia;13Jesús María;14La Molina;15La Victoria;16Lince;17Los Olivos;18Lurigancho;19Lurin;20Magdalena del Mar;21Pueblo Libre;22Miraflores;23Pachacamac;24Pucusana;25Puente Piedra;26Punta Hermosa;27Punta Negra;28Rímac;29San Bartolo;30San Borja;31San Isidro;32San Juan de Lurigancho;33San Juan de Miraflores;34San Luis;35San Martín de Porres;36San Miguel;37Santa Anita;38Santa María del Mar;39Santa Rosa;40Santiago de Surco;41Surquillo;42Villa El Salvador;43Villa María del Triunfo;44Santa Maria de Huachipa",
"02Barranca|01Barranca;02Paramonga;03Pativilca;04Supe;05Supe Puerto",
"03Cajatambo|01Cajatambo;02Copa;03Gorgor;04Huancapon;05Manas",
"04Canta|01Canta;02Arahuay;03Huamantanga;04Huaros;05Lachaqui;06San Buenaventura;07Santa Rosa de Quives",
"05Cañete|01San Vicente de Cañete;02Asia;03Calango;04Cerro Azul;05Chilca;06Coayllo;07Imperial;08Lunahuana;09Mala;10Nuevo Imperial;11Pacaran;12Quilmana;13San Antonio;14San Luis;15Santa Cruz de Flores;16Zúñiga",
"06Huaral|01Huaral;02Atavillos Alto;03Atavillos Bajo;04Aucallama;05Chancay;06Ihuari;07Lampian;08Pacaraos;09San Miguel de Acos;10Santa Cruz de Andamarca;11Sumbilca;12Veintisiete de Noviembre",
"07Huarochirí|01Matucana;02Antioquia;03Callahuanca;04Carampoma;05Chicla;06Cuenca;07Huachupampa;08Huanza;09Huarochiri;10Lahuaytambo;11Langa;12Laraos;13Mariatana;14Ricardo Palma;15San Andrés de Tupicocha;16San Antonio;17San Bartolomé;18San Damian;19San Juan de Iris;20San Juan de Tantaranche;21San Lorenzo de Quinti;22San Mateo;23San Mateo de Otao;24San Pedro de Casta;25San Pedro de Huancayre;26Sangallaya;27Santa Cruz de Cocachacra;28Santa Eulalia;29Santiago de Anchucaya;30Santiago de Tuna;31Santo Domingo de Los Olleros;32Surco",
"08Huaura|01Huacho;02Ambar;03Caleta de Carquin;04Checras;05Hualmay;06Huaura;07Leoncio Prado;08Paccho;09Santa Leonor;10Santa María;11Sayan;12Vegueta",
"09Oyón|01Oyon;02Andajes;03Caujul;04Cochamarca;05Navan;06Pachangara",
"10Yauyos|01Yauyos;02Alis;03Allauca;04Ayaviri;05Azángaro;06Cacra;07Carania;08Catahuasi;09Chocos;10Cochas;11Colonia;12Hongos;13Huampara;14Huancaya;15Huangascar;16Huantan;17Huañec;18Laraos;19Lincha;20Madean;21Miraflores;22Omas;23Putinza;24Quinches;25Quinocay;26San Joaquín;27San Pedro de Pilas;28Tanta;29Tauripampa;30Tomas;31Tupe;32Viñac;33Vitis",
    ],
"16Loreto": [
"01Maynas|01Iquitos;02Alto Nanay;03Fernando Lores;04Indiana;05Las Amazonas;06Mazan;07Napo;08Punchana;10Torres Causana;12Belén;13San Juan Bautista",
"02Alto Amazonas|01Yurimaguas;02Balsapuerto;05Jeberos;06Lagunas;10Santa Cruz;11Teniente Cesar López Rojas",
"03Loreto|01Nauta;02Parinari;03Tigre;04Trompeteros;05Urarinas",
"04Mariscal Ramón Castilla|01Ramón Castilla;02Pebas;03Yavari;04San Pablo",
"05Requena|01Requena;02Alto Tapiche;03Capelo;04Emilio San Martín;05Maquia;06Puinahua;07Saquena;08Soplin;09Tapiche;10Jenaro Herrera;11Yaquerana",
"06Ucayali|01Contamana;02Inahuaya;03Padre Márquez;04Pampa Hermosa;05Sarayacu;06Vargas Guerra",
"07Datem del Marañón|01Barranca;02Cahuapanas;03Manseriche;04Morona;05Pastaza;06Andoas",
"08Putumayo|01Putumayo;02Rosa Panduro;03Teniente Manuel Clavero;04Yaguas",
    ],
"17Madre de Dios": [
"01Tambopata|01Tambopata;02Inambari;03Las Piedras;04Laberinto",
"02Manu|01Manu;02Fitzcarrald;03Madre de Dios;04Huepetuhe",
"03Tahuamanu|01Iñapari;02Iberia;03Tahuamanu",
    ],
"18Moquegua": [
"01Mariscal Nieto|01Moquegua;02Carumas;03Cuchumbaya;04Samegua;05San Cristóbal;06Torata",
"02General Sánchez Cerro|01Omate;02Chojata;03Coalaque;04Ichuña;05La Capilla;06Lloque;07Matalaque;08Puquina;09Quinistaquillas;10Ubinas;11Yunga",
"03Ilo|01Ilo;02El Algarrobal;03Pacocha",
    ],
"19Pasco": [
"01Pasco|01Chaupimarca;02Huachon;03Huariaca;04Huayllay;05Ninacaca;06Pallanchacra;07Paucartambo;08San Francisco de Asís de Yarusyacan;09Simon Bolívar;10Ticlacayan;11Tinyahuarco;12Vicco;13Yanacancha",
"02Daniel Alcides Carrión|01Yanahuanca;02Chacayan;03Goyllarisquizga;04Paucar;05San Pedro de Pillao;06Santa Ana de Tusi;07Tapuc;08Vilcabamba",
"03Oxapampa|01Oxapampa;02Chontabamba;03Huancabamba;04Palcazu;05Pozuzo;06Puerto Bermúdez;07Villa Rica;08Constitución",
    ],
"20Piura": [
"01Piura|01Piura;04Castilla;05Catacaos;07Cura Mori;08El Tallan;09La Arena;10La Unión;11Las Lomas;14Tambo Grande;15Veintiseis de Octubre",
"02Ayabaca|01Ayabaca;02Frias;03Jilili;04Lagunas;05Montero;06Pacaipampa;07Paimas;08Sapillica;09Sicchez;10Suyo",
"03Huancabamba|01Huancabamba;02Canchaque;03El Carmen de la Frontera;04Huarmaca;05Lalaquiz;06San Miguel de El Faique;07Sondor;08Sondorillo",
"04Morropón|01Chulucanas;02Buenos Aires;03Chalaco;04La Matanza;05Morropon;06Salitral;07San Juan de Bigote;08Santa Catalina de Mossa;09Santo Domingo;10Yamango",
"05Paita|01Paita;02Amotape;03Arenal;04Colan;05La Huaca;06Tamarindo;07Vichayal",
"06Sullana|01Sullana;02Bellavista;03Ignacio Escudero;04Lancones;05Marcavelica;06Miguel Checa;07Querecotillo;08Salitral",
"07Talara|01Pariñas;02El Alto;03La Brea;04Lobitos;05Los Organos;06Mancora",
"08Sechura|01Sechura;02Bellavista de la Unión;03Bernal;04Cristo Nos Valga;05Vice;06Rinconada Llicuar",
    ],
"21Puno": [
"01Puno|01Puno;02Acora;03Amantani;04Atuncolla;05Capachica;06Chucuito;07Coata;08Huata;09Mañazo;10Paucarcolla;11Pichacani;12Plateria;13San Antonio;14Tiquillaca;15Vilque",
"02Azángaro|01Azángaro;02Achaya;03Arapa;04Asillo;05Caminaca;06Chupa;07José Domingo Choquehuanca;08Muñani;09Potoni;10Saman;11San Anton;12San José;13San Juan de Salinas;14Santiago de Pupuja;15Tirapata",
"03Carabaya|01Macusani;02Ajoyani;03Ayapata;04Coasa;05Corani;06Crucero;07Ituata;08Ollachea;09San Gaban;10Usicayos",
"04Chucuito|01Juli;02Desaguadero;03Huacullani;04Kelluyo;05Pisacoma;06Pomata;07Zepita",
"05El Collao|01Ilave;02Capazo;03Pilcuyo;04Santa Rosa;05Conduriri",
"06Huancané|01Huancane;02Cojata;03Huatasani;04Inchupalla;05Pusi;06Rosaspata;07Taraco;08Vilque Chico",
"07Lampa|01Lampa;02Cabanilla;03Calapuja;04Nicasio;05Ocuviri;06Palca;07Paratia;08Pucara;09Santa Lucia;10Vilavila",
"08Melgar|01Ayaviri;02Antauta;03Cupi;04Llalli;05Macari;06Nuñoa;07Orurillo;08Santa Rosa;09Umachiri",
"09Moho|01Moho;02Conima;03Huayrapata;04Tilali",
"10San Antonio de Putina|01Putina;02Ananea;03Pedro Vilca Apaza;04Quilcapuncu;05Sina",
"11San Román|01Juliaca;02Cabana;03Cabanillas;04Caracoto;05San Miguel",
"12Sandia|01Sandia;02Cuyocuyo;03Limbani;04Patambuco;05Phara;06Quiaca;07San Juan del Oro;08Yanahuaya;09Alto Inambari;10San Pedro de Putina Punco",
"13Yunguyo|01Yunguyo;02Anapia;03Copani;04Cuturapi;05Ollaraya;06Tinicachi;07Unicachi",
    ],
"22San Martín": [
"01Moyobamba|01Moyobamba;02Calzada;03Habana;04Jepelacio;05Soritor;06Yantalo",
"02Bellavista|01Bellavista;02Alto Biavo;03Bajo Biavo;04Huallaga;05San Pablo;06San Rafael",
"03El Dorado|01San José de Sisa;02Agua Blanca;03San Martín;04Santa Rosa;05Shatoja",
"04Huallaga|01Saposoa;02Alto Saposoa;03El Eslabón;04Piscoyacu;05Sacanche;06Tingo de Saposoa",
"05Lamas|01Lamas;02Alonso de Alvarado;03Barranquita;04Caynarachi;05Cuñumbuqui;06Pinto Recodo;07Rumisapa;08San Roque de Cumbaza;09Shanao;10Tabalosos;11Zapatero",
"06Mariscal Cáceres|01Juanjuí;02Campanilla;03Huicungo;04Pachiza;05Pajarillo",
"07Picota|01Picota;02Buenos Aires;03Caspisapa;04Pilluana;05Pucacaca;06San Cristóbal;07San Hilarión;08Shamboyacu;09Tingo de Ponasa;10Tres Unidos",
"08Rioja|01Rioja;02Awajun;03Elías Soplin Vargas;04Nueva Cajamarca;05Pardo Miguel;06Posic;07San Fernando;08Yorongos;09Yuracyacu",
"09San Martín|01Tarapoto;02Alberto Leveau;03Cacatachi;04Chazuta;05Chipurana;06El Porvenir;07Huimbayoc;08Juan Guerra;09La Banda de Shilcayo;10Morales;11Papaplaya;12San Antonio;13Sauce;14Shapaja",
"10Tocache|01Tocache;02Nuevo Progreso;03Polvora;04Shunte;05Uchiza;06Santa Lucia",
    ],
"23Tacna": [
"01Tacna|01Tacna;02Alto de la Alianza;03Calana;04Ciudad Nueva;05Inclan;06Pachia;07Palca;08Pocollay;09Sama;10Coronel Gregorio Albarracín Lanchipa;11La Yarada los Palos",
"02Candarave|01Candarave;02Cairani;03Camilaca;04Curibaya;05Huanuara;06Quilahuani",
"03Jorge Basadre|01Locumba;02Ilabaya;03Ite",
"04Tarata|01Tarata;02Héroes Albarracín;03Estique;04Estique-Pampa;05Sitajara;06Susapaya;07Tarucachi;08Ticaco",
    ],
"24Tumbes": [
"01Tumbes|01Tumbes;02Corrales;03La Cruz;04Pampas de Hospital;05San Jacinto;06San Juan de la Virgen",
"02Contralmirante Villar|01Zorritos;02Casitas;03Canoas de Punta Sal",
"03Zarumilla|01Zarumilla;02Aguas Verdes;03Matapalo;04Papayal",
    ],
"25Ucayali": [
"01Coronel Portillo|01Calleria;02Campoverde;03Iparia;04Masisea;05Yarinacocha;06Nueva Requena;07Manantay",
"02Atalaya|01Raymondi;02Sepahua;03Tahuania;04Yurua",
"03Padre Abad|01Padre Abad;02Irazola;03Curimana;04Neshuya;05Alexander Von Humboldt;06Huipoca;07Boqueron",
"04Purús|01Purus",
    ],
  };

  const LIST = []; // { id, dep, prov, dist }
  const DEPS = [];
  const PROVS = [];
  Object.entries(DATA).sort(([a], [b]) => a.localeCompare(b)).forEach(([key, provs]) => {
    const d = key.slice(0, 2);
    const dep = key.slice(2);
    DEPS.push([d, dep]);
    provs.forEach((row) => {
      const [head, dists] = row.split('|');
      const p = d + head.slice(0, 2);
      const prov = head.slice(2);
      PROVS.push([p, prov]);
      dists.split(';').forEach((item) => LIST.push({ id: p + item.slice(0, 2), dep, prov, dist: item.slice(2) }));
    });
  });
  const BY_ID = new Map(LIST.map((item) => [item.id, item]));
  const norm = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
    .replace(/PROV(INCIA)? CONST(ITUCIONAL)? DEL CALLAO/g, 'CALLAO');

  // Frases con las que puede terminar una dirección, de la más precisa a la menos precisa.
  const PHRASES = LIST.flatMap((item) => {
    const [dep, prov, dist] = [item.dep, item.prov, item.dist].map(norm);
    return [`${dep} ${prov} ${dist}`, `${dist} ${prov} ${dep}`, `${dist} ${prov}`, `${dist} ${dep}`]
      .map((text, i) => ({ id: item.id, text, rank: i < 2 ? 0 : i - 1 }));
  });
  const PLACES = new Set([...DEPS, ...PROVS].map(([, name]) => norm(name)));

  /** Ubigeo de una dirección que termina en «Miraflores, Lima» o «LIMA - LIMA - MIRAFLORES». '' si hay duda. */
  function detectar(address) {
    // Primero tal cual («Mi Perú» es un distrito); si no, sin el «Perú» del final.
    const full = String(address || '');
    return match(full) || match(full.replace(/[\s,.\-–]*per[uú][\s.]*$/i, ''));
  }
  function match(clean) {
    const text = ` ${norm(clean)}`;
    const found = PHRASES.filter((phrase) => text.endsWith(` ${phrase.text}`))
      .sort((a, b) => b.text.length - a.text.length || a.rank - b.rank);
    if (found.length) {
      const same = found.filter((item) => item.text.length === found[0].text.length && item.rank === found[0].rank);
      return new Set(same.map((item) => item.id)).size === 1 ? found[0].id : '';
    }
    // Solo el distrito después de una coma, un guion o un número. «Lima» a secas no basta: puede ser otro distrito.
    const last = norm(clean.split(/[,–-]|\d/).pop());
    if (!last || PLACES.has(last)) return '';
    const only = LIST.filter((item) => norm(item.dist) === last);
    return only.length === 1 ? only[0].id : '';
  }

  const options = (label, list) => `<option value="">${label}</option>${list.map(([id, name]) => `<option value="${id}">${GR.esc(name)}</option>`).join('')}`;

  /** Conecta departamento, provincia y distrito con la casilla del ubigeo y con la dirección. */
  function enlazar({ direccion, departamento, provincia, distrito, ubigeo }) {
    const byName = (list) => list.sort((a, b) => a[1].localeCompare(b[1], 'es'));
    function show(dep, prov, dist) {
      departamento.value = dep;
      provincia.innerHTML = options('Elige la provincia', byName(PROVS.filter(([id]) => dep && id.startsWith(dep))));
      provincia.value = prov;
      provincia.disabled = !dep;
      distrito.innerHTML = options('Elige el distrito', byName(LIST.filter((item) => prov && item.id.startsWith(prov)).map((item) => [item.id, item.dist])));
      distrito.value = dist;
      distrito.disabled = !prov;
    }
    // auto: lo dedujo la dirección, así que otra dirección puede reemplazarlo.
    function set(id, auto = false) {
      ubigeo.value = id;
      ubigeo.dataset.auto = auto ? '1' : '';
      if (BY_ID.has(id)) show(id.slice(0, 2), id.slice(0, 4), id);
      else show('', '', '');
    }
    function fromAddress() {
      if (ubigeo.value && !ubigeo.dataset.auto) return;
      const id = detectar(direccion.value);
      if (id || ubigeo.dataset.auto) set(id, true);
    }
    function pick(id) { ubigeo.value = id; ubigeo.dataset.auto = ''; }
    departamento.innerHTML = options('Elige el departamento', byName([...DEPS]));
    departamento.addEventListener('change', () => { show(departamento.value, '', ''); pick(''); });
    provincia.addEventListener('change', () => { show(departamento.value, provincia.value, ''); pick(''); });
    distrito.addEventListener('change', () => pick(distrito.value));
    ubigeo.addEventListener('input', () => set(ubigeo.value.replace(/\D/g, '')));
    direccion.addEventListener('input', fromAddress);
    set(ubigeo.value);
    return {
      set,
      /** Pone la dirección y su ubigeo; si no se conoce el ubigeo, lo deduce de la dirección. */
      llenar(address, id = '') {
        direccion.value = address;
        const known = BY_ID.has(String(id)) ? String(id) : detectar(address);
        set(known, true);
      },
    };
  }

  GR.ubigeos = { lista: LIST, detectar, enlazar };
})();
