/**
 * Catálogo de marcas e modelos de motas (mercado europeu, modelos atuais e os
 * mais comuns dos últimos anos). Não é exaustivo: na app há sempre a opção
 * "Outro modelo" para escrever o nome à mão.
 */
export type BikeBrand = { name: string; models: string[] };

export const bikeCatalog: BikeBrand[] = [
  { name: 'Aprilia', models: ['RS 457', 'RS 660', 'RSV4', 'RSV4 Factory', 'Tuono 457', 'Tuono 660', 'Tuono V4', 'Tuareg 660', 'Shiver 900', 'Dorsoduro 900', 'SR GT 125', 'SR GT 200', 'SX 125', 'RS 125', 'Tuono 125', 'Caponord 1200'] },
  { name: 'Benelli', models: ['TRK 502', 'TRK 502 X', 'TRK 702', 'TRK 702 X', 'TRK 251', 'Leoncino 500', 'Leoncino 800', 'Leoncino 250', '752S', 'BN 125', 'Imperiale 400', 'Tornado 402', 'Zafferano 250'] },
  { name: 'Beta', models: ['Alp 4.0', 'Alp 200', 'RR 125', 'RR 300', 'RR 350', 'RR 390', 'RR 430', 'RR 480', 'RR 2T 250', 'Xtrainer 300', 'RR 50'] },
  { name: 'Bimota', models: ['KB4', 'KB4 RC', 'Tera', 'Tesi H2', 'Tesi 3D'] },
  { name: 'BMW', models: ['R 1300 GS', 'R 1300 GS Adventure', 'R 1250 GS', 'R 1250 GS Adventure', 'R 1200 GS', 'R 1200 GS Adventure', 'F 900 GS', 'F 900 GS Adventure', 'F 850 GS', 'F 850 GS Adventure', 'F 800 GS', 'F 750 GS', 'F 700 GS', 'G 310 GS', 'G 310 R', 'R 1300 RT', 'R 1250 RT', 'R 1200 RT', 'R 1300 RS', 'R 1250 RS', 'R 1300 R', 'R 1250 R', 'K 1600 GT', 'K 1600 GTL', 'K 1600 B', 'K 1600 Grand America', 'S 1000 RR', 'M 1000 RR', 'S 1000 R', 'M 1000 R', 'S 1000 XR', 'M 1000 XR', 'F 900 R', 'F 900 XR', 'F 800 R', 'R nineT', 'R 12 nineT', 'R 12', 'R 18', 'R 18 Classic', 'R 18 B', 'R 18 Transcontinental', 'C 400 X', 'C 400 GT', 'CE 02', 'CE 04', 'C 650 GT'] },
  { name: 'Brixton', models: ['Crossfire 500', 'Crossfire 500 X', 'Cromwell 1200', 'Cromwell 250', 'Cromwell 125', 'Felsberg 125', 'Felsberg 250', 'Sunray 125', 'Storr 500'] },
  { name: 'CFMoto', models: ['800MT', '800MT Explore', '700MT', '450MT', '800NK', '700CL-X', '675NK', '450NK', '450SR', '450SS', '300NK', '300SR', '125NK', '700CL-X Sport', '1250TR-G', 'Ibex 450', 'Ibex 800'] },
  { name: 'Ducati', models: ['Multistrada V4', 'Multistrada V4 S', 'Multistrada V4 Rally', 'Multistrada V4 Pikes Peak', 'Multistrada V2', 'Multistrada 950', 'Multistrada 1260', 'Multistrada 1200', 'DesertX', 'DesertX Rally', 'DesertX Discovery', 'Panigale V4', 'Panigale V4 S', 'Panigale V2', 'Streetfighter V4', 'Streetfighter V2', 'Monster', 'Monster +', 'Monster SP', 'Monster 821', 'Monster 1200', 'Hypermotard 950', 'Hypermotard 698 Mono', 'SuperSport 950', 'Diavel V4', 'XDiavel', 'Scrambler Icon', 'Scrambler Full Throttle', 'Scrambler Nightshift', 'Scrambler 1100', 'Scrambler Desert Sled'] },
  { name: 'Fantic', models: ['Caballero 500', 'Caballero 700', 'Caballero 125', 'Stealth 125', 'XEF 125', 'XEF 250 Trail', 'XMF 125'] },
  { name: 'GasGas', models: ['ES 700', 'SM 700', 'EC 250', 'EC 300', 'EC 250F', 'EC 350F', 'MC 250F', 'MC 450F', 'TXT Racing'] },
  { name: 'Harley-Davidson', models: ['Pan America 1250', 'Pan America 1250 Special', 'Road Glide', 'Road Glide Special', 'Street Glide', 'Street Glide Special', 'Road King', 'Road King Special', 'Electra Glide', 'Ultra Limited', 'CVO Road Glide', 'CVO Street Glide', 'Fat Boy', 'Fat Bob', 'Heritage Classic', 'Low Rider S', 'Low Rider ST', 'Breakout', 'Street Bob', 'Softail Standard', 'Sportster S', 'Nightster', 'Nightster Special', 'Iron 883', 'Forty-Eight', 'X350', 'X500'] },
  { name: 'Honda', models: ['CRF1100L Africa Twin', 'CRF1100L Africa Twin Adventure Sports', 'CRF1000L Africa Twin', 'XL750 Transalp', 'NC750X', 'NC700X', 'X-ADV', 'NT1100', 'CB500X', 'NX500', 'CRF300L', 'CRF300 Rally', 'CB125F', 'CB125R', 'CB300R', 'CB500F', 'CB500 Hornet', 'CB750 Hornet', 'CB1000 Hornet', 'CB650R', 'CB650F', 'CB1000R', 'CBR500R', 'CBR650R', 'CBR600RR', 'CBR1000RR-R Fireblade', 'CBR1000RR Fireblade', 'CB1300', 'VFR800F', 'VFR800X Crossrunner', 'VFR1200F', 'Crosstourer', 'Gold Wing', 'Gold Wing Tour', 'Deauville 700', 'Rebel 500', 'Rebel 1100', 'CMX500 Rebel', 'Shadow 750', 'NT700V Deauville', 'Varadero 1000', 'Varadero 125', 'Forza 125', 'Forza 350', 'Forza 750', 'ADV350', 'SH125i', 'SH150i', 'SH350i', 'PCX125', 'Integra 750', 'MSX125 Grom', 'Monkey 125', 'Super Cub C125', 'Transalp 700', 'XL650V Transalp', 'Dominator NX650'] },
  { name: 'Husqvarna', models: ['Norden 901', 'Norden 901 Expedition', 'Svartpilen 401', 'Svartpilen 801', 'Vitpilen 401', 'Vitpilen 801', 'Svartpilen 125', '701 Enduro', '701 Supermoto', 'FE 350', 'FE 450', 'TE 300', 'FC 450'] },
  { name: 'Hyosung', models: ['GV 300S Aquila', 'GT 650', 'GV 650', 'GT 125', 'GV 125'] },
  { name: 'Indian', models: ['Scout', 'Scout Bobber', 'Scout Rogue', 'Sport Scout', 'Super Scout', 'Chief', 'Chief Bobber', 'Super Chief', 'Chieftain', 'Springfield', 'Roadmaster', 'Challenger', 'Pursuit', 'FTR', 'FTR Rally', 'FTR Sport'] },
  { name: 'Kawasaki', models: ['Versys 1100', 'Versys 1000', 'Versys 650', 'Versys-X 300', 'KLR650', 'KLE500', 'Ninja 125', 'Ninja 400', 'Ninja 500', 'Ninja 650', 'Ninja 1000SX', 'Ninja H2', 'Ninja H2 SX', 'Ninja ZX-4RR', 'Ninja ZX-6R', 'Ninja ZX-10R', 'Ninja 7 Hybrid', 'Z125', 'Z400', 'Z500', 'Z650', 'Z650RS', 'Z750', 'Z800', 'Z900', 'Z900RS', 'Z1000', 'Z H2', 'Eliminator 500', 'Vulcan S', 'W800', 'KLX300', 'KLX230', 'ER-6n', 'ER-6f', 'GTR 1400', 'Tourer 1400'] },
  { name: 'Keeway', models: ['RKF 125', 'RKS 125', 'V302C', 'K-Light 125', 'Vieste 300', 'Superlight 125'] },
  { name: 'KTM', models: ['1390 Super Adventure S', '1390 Super Adventure R', '1290 Super Adventure S', '1290 Super Adventure R', '1190 Adventure', '1090 Adventure', '890 Adventure', '890 Adventure R', '790 Adventure', '790 Adventure R', '390 Adventure', '390 Adventure R', '390 Enduro R', '1390 Super Duke R', '1290 Super Duke R', '1290 Super Duke GT', '990 Duke', '890 Duke', '790 Duke', '390 Duke', '250 Duke', '125 Duke', 'RC 390', 'RC 125', '690 SMC R', '690 Enduro R', 'EXC 300', 'EXC-F 350', 'EXC-F 450', '500 EXC-F'] },
  { name: 'Kymco', models: ['AK 550', 'Xciting 400i', 'Downtown 350i', 'DT X360', 'Agility 125', 'People S 125', 'Like 125', 'Super Dink 350', 'CV3'] },
  { name: 'Macbor', models: ['Montana XR5 500', 'Montana XR3 125', 'Eight Mile 500', 'Rockster Flat 125', 'Fifty Eight 125'] },
  { name: 'Moto Guzzi', models: ['Stelvio', 'V85 TT', 'V85 TT Travel', 'V100 Mandello', 'V100 Mandello S', 'V7 Stone', 'V7 Special', 'V7 Sport', 'V9 Bobber', 'V9 Roamer', 'California 1400', 'Audace', 'Griso 1200', 'Norge 1200', 'Stelvio 1200 NTX', 'Breva 1100'] },
  { name: 'Moto Morini', models: ['X-Cape 650', 'X-Cape 700', 'Seiemmezzo STR', 'Seiemmezzo SCR', 'Corsaro 1200', 'Calibro 650'] },
  { name: 'MV Agusta', models: ['Enduro Veloce', 'Lucky Explorer 5.5', 'Brutale 800', 'Brutale 1000', 'Dragster 800', 'F3 800', 'Superveloce', 'Turismo Veloce', 'Rush 1000'] },
  { name: 'Peugeot', models: ['XP400', 'Metropolis 400', 'Pulsion 125', 'Tweet 125', 'Django 125', 'Kisbee 50'] },
  { name: 'Piaggio', models: ['MP3 300', 'MP3 400', 'MP3 530', 'Beverly 300', 'Beverly 400', 'Medley 125', 'Liberty 125', 'X7', 'X10'] },
  { name: 'Royal Enfield', models: ['Himalayan 450', 'Himalayan 411', 'Scram 411', 'Interceptor 650', 'Continental GT 650', 'Super Meteor 650', 'Shotgun 650', 'Bear 650', 'Classic 650', 'Classic 350', 'Bullet 350', 'Meteor 350', 'Hunter 350', 'Guerrilla 450'] },
  { name: 'Sherco', models: ['300 SE Factory', '250 SE Factory', '450 SEF Factory', '125 SE', 'Trial 300 ST'] },
  { name: 'Suzuki', models: ['V-Strom 1050', 'V-Strom 1050DE', 'V-Strom 1000', 'V-Strom 800DE', 'V-Strom 800', 'V-Strom 650', 'V-Strom 650XT', 'V-Strom 250', 'DR-Z400', 'DR650', 'GSX-S1000', 'GSX-S1000GT', 'GSX-S1000GX', 'GSX-S950', 'GSX-S750', 'GSX-S125', 'GSX-8S', 'GSX-8R', 'GSX-R125', 'GSX-R600', 'GSX-R750', 'GSX-R1000', 'GSX-R1000R', 'Hayabusa', 'Katana', 'SV650', 'SV650X', 'Bandit 650', 'Bandit 1250', 'GSR750', 'Burgman 125', 'Burgman 400', 'Burgman 650', 'Intruder 800', 'Intruder 1800', 'Address 125'] },
  { name: 'SWM', models: ['Superdual 600', 'Superdual X', 'Six Days 500', 'Gran Milano 440', 'RS 125 R', 'SM 500 R'] },
  { name: 'SYM', models: ['Maxsym TL 508', 'Maxsym 400', 'Joymax Z 300', 'Cruisym 300', 'ADX 300', 'Symphony 125', 'Jet 14', 'Fiddle 125', 'NH T 125'] },
  { name: 'Triumph', models: ['Tiger 1200 GT', 'Tiger 1200 GT Pro', 'Tiger 1200 GT Explorer', 'Tiger 1200 Rally Pro', 'Tiger 1200 Rally Explorer', 'Tiger 900 GT', 'Tiger 900 GT Pro', 'Tiger 900 Rally Pro', 'Tiger 850 Sport', 'Tiger 800 XC', 'Tiger 800 XR', 'Tiger Explorer 1200', 'Tiger Sport 660', 'Tiger Sport 800', 'Scrambler 400 X', 'Speed 400', 'Trident 660', 'Street Triple 765 R', 'Street Triple 765 RS', 'Street Triple 675', 'Speed Triple 1200 RS', 'Speed Triple 1200 RR', 'Daytona 660', 'Daytona 675', 'Speed Twin 900', 'Speed Twin 1200', 'Bonneville T100', 'Bonneville T120', 'Bonneville Bobber', 'Bonneville Speedmaster', 'Thruxton RS', 'Scrambler 900', 'Scrambler 1200 X', 'Scrambler 1200 XE', 'Rocket 3 R', 'Rocket 3 GT', 'Trophy 1200', 'Sprint GT 1050'] },
  { name: 'Voge', models: ['DS900X', 'DS800X Rally', 'DS625X', '525DSX', '300 Rally', '650DSX', '500DS', '300DS', '525R', '900DSX', 'SR4 Max', 'SR1 ADV'] },
  { name: 'Yamaha', models: ['Ténéré 700', 'Ténéré 700 World Raid', 'Ténéré 700 Explore', 'XT1200Z Super Ténéré', 'XT660Z Ténéré', 'XT660R', 'Tracer 9', 'Tracer 9 GT', 'Tracer 9 GT+', 'Tracer 7', 'Tracer 7 GT', 'Tracer 900', 'Tracer 700', 'FJR1300', 'Niken', 'MT-125', 'MT-03', 'MT-07', 'MT-09', 'MT-09 SP', 'MT-10', 'MT-10 SP', 'XSR125', 'XSR700', 'XSR900', 'XSR900 GP', 'R125', 'R3', 'R7', 'R6', 'R1', 'R1M', 'FZ1', 'FZ6', 'FZ8', 'XJ6', 'Fazer 8', 'TDM 900', 'XJR1300', 'Bolt', 'XV950', 'TMAX', 'TMAX Tech MAX', 'XMAX 125', 'XMAX 300', 'XMAX 400', 'NMAX 125', 'Tricity 300', 'WR250F', 'WR450F', 'Ténéré 660'] },
  { name: 'Zero Motorcycles', models: ['DSR/X', 'DSR', 'DS', 'SR/F', 'SR/S', 'SR', 'S', 'FX', 'FXE'] },
  { name: 'Zontes', models: ['T 350', 'T2 310', '350 T2', '703 F', '703 RR', '350 R', '350 X', '125 G1', '350 D', 'M 350'] },
];

export const bikeBrands = bikeCatalog.map((b) => b.name);

export function bikeModels(brand: string): string[] {
  return bikeCatalog.find((b) => b.name === brand)?.models ?? [];
}

/** Pesquisa sem acentos nem maiúsculas. */
export function searchOptions(options: string[], query: string): string[] {
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = norm(query.trim());
  if (!q) return options;
  return options.filter((o) => norm(o).includes(q));
}
