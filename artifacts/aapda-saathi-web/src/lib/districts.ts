export interface District {
  id: string;
  en: string;
  ur: string;
  lat: number;
  lon: number;
  region: 'kp' | 'other';
  province?: string;
}

const kp = (id: string, en: string, ur: string, lat: number, lon: number): District => ({
  id, en, ur, lat, lon, region: 'kp',
});
const o = (id: string, en: string, ur: string, lat: number, lon: number, province: string): District => ({
  id, en, ur, lat, lon, region: 'other', province,
});

/** All Khyber Pakhtunkhwa districts incl. recent splits (approx. district HQ coordinates). */
export const KP_DISTRICTS: District[] = [
  kp('abbottabad', 'Abbottabad', 'ایبٹ آباد', 34.1688, 73.2215),
  kp('bajaur', 'Bajaur', 'باجوڑ', 34.7865, 71.5249),
  kp('bannu', 'Bannu', 'بنوں', 32.9889, 70.6056),
  kp('battagram', 'Battagram', 'بٹگرام', 34.6796, 73.0233),
  kp('buner', 'Buner', 'بونیر', 34.5200, 72.4840),
  kp('central-dir', 'Central Dir', 'سینٹرل دیر', 34.9900, 71.8700),
  kp('charsadda', 'Charsadda', 'چارسدہ', 34.1453, 71.7308),
  kp('dera-ismail-khan', 'Dera Ismail Khan', 'ڈیرہ اسماعیل خان', 31.8313, 70.9017),
  kp('hangu', 'Hangu', 'ہنگو', 33.5281, 71.0571),
  kp('haripur', 'Haripur', 'ہری پور', 33.9946, 72.9343),
  kp('karak', 'Karak', 'کرک', 33.1167, 71.0939),
  kp('khyber', 'Khyber', 'خیبر', 34.0067, 71.3740),
  kp('kohat', 'Kohat', 'کوہاٹ', 33.5869, 71.4429),
  kp('kolai-palas', 'Kolai Palas', 'کولائی پالس', 35.0300, 73.0900),
  kp('kurram', 'Kurram', 'کرم', 33.8700, 70.0900),
  kp('lakki-marwat', 'Lakki Marwat', 'لکی مروت', 32.6079, 70.9116),
  kp('lower-chitral', 'Lower Chitral', 'لوئر چترال', 35.8518, 71.7864),
  kp('lower-dir', 'Lower Dir', 'لوئر دیر', 34.8440, 71.9040),
  kp('lower-kohistan', 'Lower Kohistan', 'لوئر کوہستان', 34.9200, 73.0300),
  kp('lower-south-waziristan', 'Lower South Waziristan', 'لوئر جنوبی وزیرستان', 32.3050, 69.5760),
  kp('malakand', 'Malakand', 'ملاکنڈ', 34.5656, 71.9300),
  kp('mansehra', 'Mansehra', 'مانسہرہ', 34.3302, 73.1968),
  kp('mardan', 'Mardan', 'مردان', 34.1986, 72.0404),
  kp('mohmand', 'Mohmand', 'مہمند', 34.4100, 71.4700),
  kp('north-waziristan', 'North Waziristan', 'شمالی وزیرستان', 33.0000, 70.0700),
  kp('nowshera', 'Nowshera', 'نوشہرہ', 34.0158, 71.9747),
  kp('orakzai', 'Orakzai', 'اورکزئی', 33.6700, 70.9300),
  kp('peshawar', 'Peshawar', 'پشاور', 34.0151, 71.5249),
  kp('shangla', 'Shangla', 'شانگلہ', 34.8900, 72.6000),
  kp('swabi', 'Swabi', 'صوابی', 34.1200, 72.4700),
  kp('swat', 'Swat', 'سوات', 34.7717, 72.3600),
  kp('tank', 'Tank', 'ٹانک', 32.2170, 70.3830),
  kp('torghar', 'Torghar', 'تورغر', 34.6300, 72.9300),
  kp('upper-chitral', 'Upper Chitral', 'اپر چترال', 36.2600, 72.3000),
  kp('upper-dir', 'Upper Dir', 'اپر دیر', 35.2070, 71.8760),
  kp('upper-kohistan', 'Upper Kohistan', 'اپر کوہستان', 35.2700, 73.2000),
  kp('upper-south-waziristan', 'Upper South Waziristan', 'اپر جنوبی وزیرستان', 32.5000, 69.8500),
];

export const OTHER_CITIES: District[] = [
  o('islamabad', 'Islamabad', 'اسلام آباد', 33.6844, 73.0479, 'ICT'),
  o('lahore', 'Lahore', 'لاہور', 31.5204, 74.3587, 'Punjab'),
  o('rawalpindi', 'Rawalpindi', 'راولپنڈی', 33.5651, 73.0169, 'Punjab'),
  o('faisalabad', 'Faisalabad', 'فیصل آباد', 31.4504, 73.1350, 'Punjab'),
  o('multan', 'Multan', 'ملتان', 30.1575, 71.5249, 'Punjab'),
  o('gujranwala', 'Gujranwala', 'گوجرانوالہ', 32.1877, 74.1945, 'Punjab'),
  o('sialkot', 'Sialkot', 'سیالکوٹ', 32.4945, 74.5229, 'Punjab'),
  o('bahawalpur', 'Bahawalpur', 'بہاولپور', 29.3956, 71.6836, 'Punjab'),
  o('dg-khan', 'Dera Ghazi Khan', 'ڈیرہ غازی خان', 30.0459, 70.6403, 'Punjab'),
  o('karachi', 'Karachi', 'کراچی', 24.8607, 67.0011, 'Sindh'),
  o('hyderabad', 'Hyderabad', 'حیدرآباد', 25.3960, 68.3578, 'Sindh'),
  o('sukkur', 'Sukkur', 'سکھر', 27.7052, 68.8574, 'Sindh'),
  o('larkana', 'Larkana', 'لاڑکانہ', 27.5570, 68.2264, 'Sindh'),
  o('dadu', 'Dadu', 'دادو', 26.7319, 67.7750, 'Sindh'),
  o('jacobabad', 'Jacobabad', 'جیکب آباد', 28.2769, 68.4514, 'Sindh'),
  o('quetta', 'Quetta', 'کوئٹہ', 30.1798, 66.9750, 'Balochistan'),
  o('gwadar', 'Gwadar', 'گوادر', 25.1264, 62.3225, 'Balochistan'),
  o('turbat', 'Turbat', 'تربت', 26.0031, 63.0544, 'Balochistan'),
  o('jaffarabad', 'Jaffarabad', 'جعفرآباد', 28.3020, 68.2280, 'Balochistan'),
  o('gilgit', 'Gilgit', 'گلگت', 35.9208, 74.3080, 'Gilgit-Baltistan'),
  o('skardu', 'Skardu', 'سکردو', 35.2971, 75.6333, 'Gilgit-Baltistan'),
  o('muzaffarabad', 'Muzaffarabad', 'مظفرآباد', 34.3700, 73.4711, 'AJK'),
  o('mirpur', 'Mirpur', 'میرپور', 33.1478, 73.7517, 'AJK'),
];

export const ALL_DISTRICTS = [...KP_DISTRICTS, ...OTHER_CITIES];
export const findDistrict = (id: string) => ALL_DISTRICTS.find((d) => d.id === id);
