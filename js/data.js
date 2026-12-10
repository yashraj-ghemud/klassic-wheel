// All content below comes from klassicwheels.com (catalog table, product pages,
// locations, journey, awards). Edit here to update the site.

export const SEGMENTS = [
  { id: '2w', label: '2 Wheeler', long: 'Two-wheelers', note: 'Scooter rims for India\'s best-selling scooters.', rim: 'assets/rims/Honda_KWPA.png', vehicle: 'assets/vehicles/activa.jpg' },
  { id: '3w', label: '3 Wheeler', long: 'Three-wheelers', note: 'Split and drop-centre rims for passenger and cargo autos.', rim: 'assets/rims/Atul_Gemini.png', vehicle: 'assets/vehicles/Atul-Auto.png' },
  { id: '4w', label: '4 Wheeler', long: 'Four-wheelers', note: 'Steel rims for small commercial vehicles.', rim: 'assets/rims/TATA_Ace.png', vehicle: 'assets/vehicles/Tata-ace.jpg' },
  { id: 'ev', label: 'Electric', long: 'Electric vehicles', note: 'Rims for e-rickshaws and e-scooters.', rim: 'assets/rims/Electrotherm_E_Rickshaw.png', vehicle: 'assets/vehicles/ssss.jpg' },
  { id: 'agri', label: 'Agriculture', long: 'Agriculture', note: 'Split wheels for tillers and farm machines.', rim: 'assets/rims/Kirloskar.png', vehicle: 'assets/vehicles/Power-Tiller-Image.jpg' },
];

const seg = (s) => ({ '2 Wheeler': '2w', '3 Wheeler': '3w', '4 Wheeler': '4w', 'E Scooter': 'ev', 'E Rickshaw': 'ev', Agriculture: 'agri' }[s]);

// [code, type, segment, dia, width, bore, pcd, holeDia, holes, offset, image, fittedOn, vehicleImg]
const rows = [
  ['FGO3030001', 'Split Wheel', 'Agriculture', 8, 3, 136, 174, 8.5, 4, '', 'Kirloskar.png', 'Kirloskar agricultural vehicle', 'Power-Tiller-Image.jpg', 'black'],
  ['FGA3030007', 'Split Wheel', '3 Wheeler', 8, 3, 137, 174, 8.5, 4, '', 'Atul_Gemini.png', 'Atul auto rickshaw', 'Atul-Auto.png'],
  ['FGP3030011', 'Split Wheel', '3 Wheeler', 8, 3, 136, 164, 10.5, 4, '', 'Piaggio_Ape_City.png', 'Piaggio Ape City', 'piaggio-diesel-auto-rickshaw-500x500.jpg'],
  ['FGL3030001', 'Split Wheel', '3 Wheeler', 8, 3, 52.5, 100, 10.5, 4, 16.5, '1_LML.jpg', 'LML rickshaw', 'LMLl.jpg'],
  ['FGH3020005', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 172, 10.5, 4, 20.5, 'Honda_KWPA.png', 'Honda Activa family', 'activa.jpg'],
  ['FGH3020007', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 172, 10.5, 4, 20.5, 'Honda_KZKF.png', 'Honda Dio', 'deo.jpg', 'black'],
  ['FGH3020001', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 172, 10.5, 4, 20.5, 'Honda_KWPA.png', 'Honda Activa family', 'activa.jpg'],
  ['FGH3020008', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 172, 10.5, 4, 20.5, 'Honda_KWPA.png', 'Honda Activa family', 'activa.jpg'],
  ['FGY3020001', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 172, 10.5, 4, 20.5, '1_Yamaha_Fasino.jpg', 'Yamaha Fascino', 'Yamaha_fascino_1.png'],
  ['FGY3020002', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 172, 10.5, 4, 20.5, 'Yamaha_Black.png', 'Yamaha Ray', 'ray.jpg', 'black'],
  ['FGK3020002', 'Drop Centre', '2 Wheeler', 10, 2.15, 147, 170, 10.5, 4, 20.5, 'Suzuki_Access.png', 'Suzuki Access', 'access.jpg'],
  ['FGM3020001', 'Drop Centre', '2 Wheeler', 10, 2.15, 154.2, 176, 8.3, 4, 25, 'Mahindra_Duro.png', 'Mahindra Flyte', 'flyte.jpg'],
  ['FGM3020002', 'Drop Centre', '2 Wheeler', 10, 2.15, 154.2, 176, 8.3, 4, 25, 'Mahindra_Duro.png', 'Mahindra Flyte', 'flyte.jpg'],
  ['FGE3020001', 'Drop Centre', 'E Scooter', 10, 2.15, 147, 170, 10.5, 4, 20.5, '', 'Electric scooter', ''],
  ['FGP3020002', 'Drop Centre', '2 Wheeler', 10, 2.15, 176, 195, 10.5, 3, 12, '1_Vespa_Front.jpg', 'Piaggio Vespa', 'Piaggio_Vespa.jpg'],
  ['FGA3030009', 'Drop Centre', '3 Wheeler', 10, 3, 137.5, 162, 10.5, 4, 3.5, 'Atul_Shakti.jpg', 'Atul Shakti', ''],
  ['FGE3030002', 'Drop Centre', 'E Rickshaw', 10, 3, 63, 100, 15, 4, 3.5, 'Electrotherm_E_Rickshaw.png', 'Electrotherm e-rickshaw', 'ssss.jpg'],
  ['FGM3030002', 'Drop Centre', '3 Wheeler', 10, 3, 156, 178, 10.5, 5, 3.5, '', 'Mahindra three-wheeler', ''],
  ['FGB3030006', 'Drop Centre', '3 Wheeler', 10, 3, 52, 70, 10.2, 4, 16.4, 'BAJAJ_Optima.png', 'Bajaj Optima', 'bajaj-optima-1.png'],
  ['FGM3030001', 'Drop Centre', '3 Wheeler', 10, 3.5, '', 100, 13.6, 4, 27.5, 'Mahindra_Alfa.jpg', 'Mahindra Alfa', 'Mahindra_Alfa_1.png'],
  ['FGP3030001', 'Drop Centre', '3 Wheeler', 10, 3.5, '', 100, 13.6, 3, 28, '', 'Piaggio Ape', 'piaggio-ape-goods-delivery.jpg'],
  ['FGB3030005', 'Drop Centre', '3 Wheeler', 10, 3.5, 59, 110, 15, 3, 15, 'Bajaj_Cargo.jpg', 'Bajaj RE Maxima cargo', 'Bajaj-RE-Maxima-Cargo-Three-Wheeler-1_1.jpg'],
  ['FGH3020006', 'Drop Centre', '2 Wheeler', 12, 2.15, 147, 170, 8.5, 4, 15.7, 'FGH3020006-2Wheeler.png', 'Honda Aviator', 'Honda_Aviator_1.jpg'],
  ['FGM3020007', 'Drop Centre', '2 Wheeler', 12, 2.15, 154.2, 176, 10.3, 4, 25.3, 'Mahindra_Gusto.png', 'Mahindra Gusto', 'gusto.jpg'],
  ['FGE3020002', 'Drop Centre', 'E Rickshaw', 12, 2.15, 147, 170, 8.5, 4, 15.7, '1_Kinetic_E_Rickshaw_Front.jpg', 'Kinetic e-rickshaw · front', 'E-Rickshaw.jpg'],
  ['FGE3030001', 'Drop Centre', 'E Rickshaw', 12, 2.15, 63, 100, 15, 4, 15.7, 'Kinetic_E_Richshaw_Rear.png', 'Kinetic e-rickshaw · rear', 'Atul_E_Rickshaw.jpg'],
  ['FGT3040001', 'Drop Centre', '4 Wheeler', 12, 4, 73, 114.3, 14, 4, 40, 'TATA_Ace.png', 'Tata Ace', 'Tata-ace.jpg'],
];

export const PRODUCTS = rows.map((r, i) => ({
  n: i + 1,
  code: r[0], type: r[1], segmentLabel: r[2], segment: seg(r[2]),
  dia: r[3], width: r[4], bore: r[5], pcd: r[6], hole: r[7], holes: r[8], offset: r[9],
  image: r[10] ? `assets/rims/${r[10]}` : '',
  fittedOn: r[11],
  vehicle: r[12] ? `assets/vehicles/${r[12]}` : '',
  finish: r[13] || 'silver',
}));

export const HERO_RIMS = ['FGH3020005', 'FGT3040001', 'FGB3030005', 'FGH3020007'];

export const LOCATIONS = [
  { state: 'Maharashtra', city: 'Ahmednagar', kind: 'Registered & corporate office', addr: '“Hirkesh”, Near Keshargulab Mangal Karyalaya, Station Road, Ahmednagar 414001', lat: 19.0948, lng: 74.7480, hq: true },
  { state: 'Maharashtra', city: 'Ahmednagar', kind: 'Headquarters & plant', addr: 'E7 & 8, MIDC, Nagar–Manmad Road, Ahmednagar', phone: '+91 98509 54549', lat: 19.1383, lng: 74.7120, hq: true },
  { state: 'Maharashtra', city: 'Ahmednagar', kind: 'Plant', addr: 'Plot No. L-2, MIDC, Ahmednagar 414111', lat: 19.1300, lng: 74.7000, hq: true },
  { state: 'Maharashtra', city: 'Ahmednagar', kind: 'Plant', addr: 'C/O Kinetic Engineering Ltd., Nagar–Daund Road, Ahmednagar 414001', lat: 19.0600, lng: 74.7400, hq: true },
  { state: 'Maharashtra', city: 'Ahmednagar', kind: 'Plant', addr: 'A3, MIDC, Nagapur, Ahmednagar 414111', lat: 19.1450, lng: 74.7050, hq: true },
  { state: 'Maharashtra', city: 'Baramati', kind: 'Service unit · since 2002', addr: 'D-26, MIDC, Baramati, Pune 413133', lat: 18.1792, lng: 74.6078 },
  { state: 'Haryana', city: 'Manesar', kind: 'Service unit · since 2003', addr: 'B-76, Sector 5, IMT Manesar, Haryana 122018', lat: 28.3570, lng: 76.9370 },
  { state: 'Rajasthan', city: 'Tapukara', kind: 'Service unit · since 2006', addr: 'D-27, RIICO, Tapukara Industrial Area, Dist. Alwar, Rajasthan 301707', lat: 28.0930, lng: 76.8350 },
  { state: 'Karnataka', city: 'Narsapura', kind: 'Service unit · since 2014', addr: 'Narsapura Industrial Area, Malur, Dist. Kolar, Karnataka 563130', lat: 13.1700, lng: 78.2400 },
  { state: 'Gujarat', city: 'Vithalapur', kind: 'Service unit · since 2016', addr: '62/2, Vithalapur Cross Road, Viramgam, Dist. Ahmedabad, Gujarat 382120', lat: 23.3000, lng: 72.0500 },
];

export const JOURNEY = [
  { y: 1994, t: 'First plant', d: 'Manufacturing unit set up at Ahmednagar, Maharashtra.' },
  { y: 2002, t: 'Baramati', d: 'Service unit at Baramati, Pune.' },
  { y: 2003, t: 'Manesar', d: 'Service unit at IMT Manesar, Haryana.' },
  { y: 2005, t: 'Second Ahmednagar plant', d: 'Additional manufacturing unit at Ahmednagar.' },
  { y: 2006, t: 'Tapukara', d: 'Service unit at Tapukara, Rajasthan.' },
  { y: 2012, t: 'Third Ahmednagar plant', d: 'Additional manufacturing unit at Ahmednagar.' },
  { y: 2014, t: 'Narsapura', d: 'Service unit at Narsapura, Karnataka.' },
  { y: 2016, t: 'Vithalapur', d: 'Service unit at Vithalapur, Gujarat.' },
  { y: 2018, t: 'Alloy wheels', d: 'Alloy rim manufacturing begins at Ahmednagar.' },
  { y: 2021, t: 'Alloy for export', d: 'TVS Supplier Meet award for a greenfield alloy-wheel project ramped up for exports.' },
];

export const LEADERS = [
  { name: 'Mohan Munot', role: 'Chairman', q: 'B.E. (Mech.)' },
  { name: 'Sunil Munot', role: 'Managing Director', q: 'B.E. (Mech.)' },
  { name: 'Sunit Munot', role: 'Director', q: 'B.E. (Mech.), M.S. (Material Science), USA' },
  { name: 'Sagar Munot', role: 'Director', q: 'B.E. (Mech.), M.S. (Industrial & Mfg. Systems), USA' },
  { name: 'Neeraj Munot', role: 'Director', q: 'B.E. (Polymer), M.S., USA' },
  { name: 'Kushal Munot', role: 'General Manager', q: 'B.E. (Mech.), M.S. (Industrial Management & Entrepreneurship), USA' },
  { name: 'K. Gopinathan', role: 'GM, Sales & Marketing', q: '' },
];

export const PROCESS = [
  { k: 'Press shop', d: 'Sheet metal pressing — discs and rim bands take shape.', img: 'assets/process/1_PressShop.jpg' },
  { k: 'Rim shop', d: 'Wheel-rim assembly lines roll, weld and join rim and disc.', img: 'assets/process/1_RimShop.jpg' },
  { k: 'CED coating', d: 'Cathodic electro-deposition with a nanotechnology pre-treatment protects every surface.', img: 'assets/process/1_CED.jpg' },
  { k: 'Top coat', d: 'Dedicated top-coating lines give the final finish.', img: 'assets/process/1_TopCoat.jpg' },
  { k: 'CNC shop', d: 'CNC machining for precise, true-running parts.', img: 'assets/process/1_CNCShop.jpg' },
  { k: 'Dispatch', d: 'Finished wheels are staged and dispatched to customer lines.', img: 'assets/process/1_Despatch.jpg' },
  { k: 'Transportation', d: 'Transportation across India, backed by service units in five states.', img: 'assets/process/1_Transport.jpg' },
];

export const TESTING = {
  wheel: ['Radial fatigue testing machine', 'Cornering fatigue testing machine', 'Impact tester', 'Hardness tester', 'Corrosion test', 'Weld penetration testing', '3D scanning and CMM'],
  paint: ['Hardness testing machine', 'Salt spray chamber', 'Gloss meter', 'DFT meter', 'Flexibility gauge', 'Impact tester', 'pH meter', 'Conductivity meter', 'Scratch hardness tester', 'Baking oven', 'Weighing scale · 0.001 g'],
};

export const CERTS = [
  { k: 'IATF 16949:2016', d: 'Automotive quality management system', img: 'assets/certs/IATF_Certificate_1.jpg' },
  { k: 'IATF 16949 · Annex', d: 'Certified sites and scope', img: 'assets/certs/Annex_Certificate.jpg' },
  { k: 'ISO 14001', d: 'Environmental management system', img: 'assets/certs/EMS14001-Certificate-1.jpg' },
  { k: 'ISO/TS 16949:2009', d: 'Earlier automotive QMS certificate · Unit 02', img: 'assets/certs/Klassic-Unit-02-ISO-TS-16949-Certificate-1.jpg' },
];

export const AWARDS = [
  { cat: 'customer', y: '2021–22', from: 'TVS Motor Company', t: 'Supplier Meet Award', d: 'For setting up a greenfield project and a quick ramp-up of alloy wheel production, with excellent quality, for exports.', img: 'assets/awards/Supplier-Meet-21_22.jpeg' },
  { cat: 'customer', y: '2016–17', from: 'Honda Motorcycle & Scooter India', t: 'Winner, Suppliers NH Circle Competition', d: 'West Region — for an innovative theme and winning spirit.', img: 'assets/awards/honda8.webp' },
  { cat: 'customer', y: '2016', from: 'Honda Motorcycle & Scooter India', t: 'Outstanding Contribution', d: 'Towards Honda\'s two-wheeler business and its journey in 2016.', img: 'assets/awards/honda6.webp' },
  { cat: 'customer', y: '2015', from: 'India Yamaha Motor', t: 'Supplier Award', d: 'Award from Yamaha Motor Pvt. Ltd.', img: 'assets/awards/yamaha.webp' },
  { cat: 'customer', y: '2014–15', from: 'Suzuki Motorcycle India', t: 'Vendor Performance Award', d: 'For vendor performance through 2014–15.', img: 'assets/awards/suzuki.webp' },
  { cat: 'customer', y: '2013', from: 'Honda Motorcycle & Scooter India', t: '“Dream” Award', d: 'For valuable support and contribution.', img: 'assets/awards/honda7.webp' },
  { cat: 'customer', y: '2013', from: 'Honda Motorcycle & Scooter India', t: 'NH Circle Competition', d: 'Certificate of participation, West Region.', img: 'assets/awards/honda9.webp' },
  { cat: 'customer', y: '2012', from: 'India Yamaha Motor', t: 'Bronze Award · Development', d: 'For development in 2012, presented in 2013.', img: 'assets/awards/yamaha2.webp' },
  { cat: 'customer', y: '2012', from: 'Honda Motorcycle & Scooter India', t: '“Dream” Award', d: 'For valuable support and contribution.', img: 'assets/awards/honda3.webp' },
  { cat: 'customer', y: '2008–09', from: 'Honda Motorcycle & Scooter India', t: 'Grand Award for Cost', d: 'Presented in New Delhi, 2009.', img: 'assets/awards/honda2.webp' },
  { cat: 'customer', y: '2007–08', from: 'Honda Motorcycle & Scooter India', t: 'New Model Development', d: 'Award for new model development.', img: 'assets/awards/honda10.webp' },
  { cat: 'customer', y: '2006', from: 'Honda Motorcycle & Scooter India', t: 'Valuable Contribution & Support', d: 'Presented in New Delhi, 2006.', img: 'assets/awards/honda.webp' },
  { cat: 'customer', y: '', from: 'Honda Motorcycle & Scooter India', t: '1 Crore Activas', d: 'For valuable support as the Activa crossed one crore sales.', img: '' },
  { cat: 'customer', y: '', from: 'Honda Motorcycle & Scooter India', t: 'New Model Development', d: 'Award received for new model development.', img: 'assets/awards/honda4.webp' },
  { cat: 'customer', y: '', from: 'Mahindra · Alfa', t: 'Supplier Award', d: 'Award from the Mahindra Alfa programme.', img: 'assets/awards/alfa.webp' },
  { cat: 'safety', y: '2005', from: 'Factory Safety Audit', t: 'First Award · SSI sector', d: 'Small Scale Industries sector factory safety audit competition.', img: 'assets/awards/mccca.webp' },
  { cat: 'safety', y: '', from: 'Factory Safety Audit', t: 'Second Prize', d: 'Factory safety audit competition.', img: 'assets/awards/mcccaa.webp' },
  { cat: 'media', y: '', from: 'Lokmat Media', t: '“Icons of Ahmednagar”', d: 'Recognised among the icons of Ahmednagar.', img: 'assets/awards/icon.webp' },
  { cat: 'media', y: '', from: 'Business Conference', t: 'Launch ceremony', d: 'Launching ceremony of the business conference.', img: 'assets/awards/biusiess-conf.webp' },
];

export const CLIENTS = [
  { n: 'Honda', img: 'assets/clients/honda-logo-12-300x241.png' },
  { n: 'TVS', img: 'assets/clients/TVS.png' },
  { n: 'Bajaj', img: 'assets/clients/Bajaj.jpg' },
  { n: 'Yamaha', img: 'assets/clients/800px-YamahaMotorCo.svg_-300x67.png' },
  { n: 'Suzuki', img: 'assets/clients/suzuki-logo-300x91.png' },
  { n: 'Mahindra', img: 'assets/clients/Mahindra__Mahindra_Logo.svg_-300x137.png' },
  { n: 'Tata Motors', img: 'assets/clients/TATA-Motors-e1460690644640.png' },
  { n: 'Piaggio', img: 'assets/clients/Piaggiogrouplogo-251x300.png' },
  { n: 'Vespa', img: 'assets/clients/vespa-logo-300x120.png' },
  { n: 'Ather', img: 'assets/clients/Ather_Energy_Logo.png' },
  { n: 'Ampere', img: 'assets/clients/ampere-vehicles-1.jpeg' },
  { n: 'Atul Auto', img: 'assets/clients/atul-1.jpg' },
  { n: 'Kinetic', img: 'assets/clients/kinetic.jpg' },
  { n: 'Kirloskar', img: 'assets/clients/kirloswdwkar.jpg' },
  { n: 'LML', img: 'assets/clients/LML-Logo.jpg' },
  { n: 'Electrotherm', img: 'assets/clients/electro.png' },
];
