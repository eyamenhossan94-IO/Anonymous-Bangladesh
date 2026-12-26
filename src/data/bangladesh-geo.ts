export interface DistrictInfo {
  name: string;
  nameBn: string;
  lat: number;
  lng: number;
  upazilas: string[];
}

export interface DivisionInfo {
  name: string;
  nameBn: string;
  lat: number;
  lng: number;
  zoom: number;
  districts: DistrictInfo[];
}

export const BANGLADESH_DIVISIONS: DivisionInfo[] = [
  {
    name: "Dhaka",
    nameBn: "ঢাকা",
    lat: 23.8103,
    lng: 90.4125,
    zoom: 9,
    districts: [
      { name: "Dhaka", nameBn: "ঢাকা", lat: 23.8103, lng: 90.4125, upazilas: ["Dhanmondi", "Gulshan", "Banani", "Mirpur", "Uttara", "Mohammadpur", "Motijheel", "Lalbagh", "Savar", "Dhamrai", "Keraniganj"] },
      { name: "Gazipur", nameBn: "গাজীপুর", lat: 23.9999, lng: 90.4203, upazilas: ["Gazipur Sadar", "Kaliakair", "Kaliganj", "Kapasia", "Sreepur", "Tongi"] },
      { name: "Narayanganj", nameBn: "নারায়ণগঞ্জ", lat: 23.6238, lng: 90.5000, upazilas: ["Narayanganj Sadar", "Araihazar", "Bandar", "Rupganj", "Sonargaon"] },
      { name: "Narsingdi", nameBn: "নরসিংদী", lat: 23.9322, lng: 90.7151, upazilas: ["Narsingdi Sadar", "Belabo", "Monohardi", "Palash", "Raipura", "Shibpur"] },
      { name: "Tangail", nameBn: "টাঙ্গাইল", lat: 24.2513, lng: 89.9167, upazilas: ["Tangail Sadar", "Basail", "Bhuapur", "Delduar", "Ghatail", "Madhupur", "Mirzapur", "Sakhipur"] },
      { name: "Manikganj", nameBn: "মানিকগঞ্জ", lat: 23.8617, lng: 90.0003, upazilas: ["Manikganj Sadar", "Daulatpur", "Ghior", "Harirampur", "Saturia", "Shivalaya", "Singair"] },
      { name: "Munshiganj", nameBn: "মুন্সীগঞ্জ", lat: 23.5422, lng: 90.5305, upazilas: ["Munshiganj Sadar", "Gazaria", "Lohajang", "Sirajdikhan", "Sreenagar", "Tongibari"] },
      { name: "Kishoreganj", nameBn: "কিশোরগঞ্জ", lat: 24.4449, lng: 90.7766, upazilas: ["Kishoreganj Sadar", "Austagram", "Bajitpur", "Bhairab", "Itna", "Mithamain", "Nikli"] },
      { name: "Faridpur", nameBn: "ফরিদপুর", lat: 23.6071, lng: 89.8429, upazilas: ["Faridpur Sadar", "Alfadanga", "Bhanga", "Boalmari", "Madhukhali", "Nagarkanda"] },
      { name: "Gopalganj", nameBn: "গোপালগঞ্জ", lat: 23.0051, lng: 89.8266, upazilas: ["Gopalganj Sadar", "Kashiani", "Kotalipara", "Muksudpur", "Tungipara"] },
      { name: "Madaripur", nameBn: "মাদারীপুর", lat: 23.1641, lng: 90.1897, upazilas: ["Madaripur Sadar", "Kalkini", "Rajoir", "Shibchar"] },
      { name: "Rajbari", nameBn: "রাজবাড়ী", lat: 23.7574, lng: 89.6445, upazilas: ["Rajbari Sadar", "Baliakandi", "Goalanda", "Kalukhali", "Pangsha"] },
      { name: "Shariatpur", nameBn: "শরীয়তপুর", lat: 23.2423, lng: 90.4348, upazilas: ["Shariatpur Sadar", "Bhedarganj", "Damudya", "Gosairhat", "Naria", "Zajira"] }
    ]
  },
  {
    name: "Chattogram",
    nameBn: "চট্টগ্রাম",
    lat: 22.3569,
    lng: 91.7832,
    zoom: 8,
    districts: [
      { name: "Chattogram", nameBn: "চট্টগ্রাম", lat: 22.3569, lng: 91.7832, upazilas: ["Kotwali", "Panchlaish", "Halishahar", "Patenga", "Sitakunda", "Mirsharai", "Hathazari", "Rangunia"] },
      { name: "Cox's Bazar", nameBn: "কক্সবাজার", lat: 21.4272, lng: 92.0058, upazilas: ["Cox's Bazar Sadar", "Chakaria", "Maheshkhali", "Ramu", "Teknaf", "Ukhia"] },
      { name: "Bandarban", nameBn: "বান্দরবান", lat: 22.1953, lng: 92.2184, upazilas: ["Bandarban Sadar", "Alikadam", "Lama", "Naikhongchhari", "Rowangchhari", "Ruma", "Thanchi"] },
      { name: "Rangamati", nameBn: "রাঙ্গামাটি", lat: 22.7324, lng: 92.2985, upazilas: ["Rangamati Sadar", "Baghaichhari", "Barkal", "Kaptai", "Langadu", "Naniarchar"] },
      { name: "Khagrachhari", nameBn: "খাগড়াছড়ি", lat: 23.1193, lng: 91.9847, upazilas: ["Khagrachhari Sadar", "Dighinala", "Matiranga", "Panchhari", "Ramgarh"] },
      { name: "Cumilla", nameBn: "কুমিল্লা", lat: 23.4607, lng: 91.1809, upazilas: ["Cumilla Adarsha Sadar", "Barura", "Brahmanpara", "Chandina", "Chauddagram", "Daudkandi", "Laksam"] },
      { name: "Brahmanbaria", nameBn: "ব্রাহ্মণবাড়িয়া", lat: 23.9571, lng: 91.1119, upazilas: ["Brahmanbaria Sadar", "Akhaura", "Ashuganj", "Bancharampur", "Kasba", "Nabinagar", "Sarail"] },
      { name: "Chandpur", nameBn: "চাঁদপুর", lat: 23.2333, lng: 90.6713, upazilas: ["Chandpur Sadar", "Faridganj", "Haimchar", "Haziganj", "Kachua", "Matlab Uttar"] },
      { name: "Feni", nameBn: "ফেনী", lat: 23.0159, lng: 91.3976, upazilas: ["Feni Sadar", "Chhagalnaiya", "Daganbhuiyan", "Parshuram", "Sonagazi"] },
      { name: "Lakshmipur", nameBn: "লক্ষ্মীপুর", lat: 22.9447, lng: 90.8282, upazilas: ["Lakshmipur Sadar", "Kamalnagar", "Raipur", "Ramganj", "Ramgati"] },
      { name: "Noakhali", nameBn: "নোয়াখালী", lat: 22.8696, lng: 91.0994, upazilas: ["Noakhali Sadar", "Begumganj", "Chatkhil", "Companiganj", "Hatiya", "Senbagh", "Subarnachar"] }
    ]
  },
  {
    name: "Sylhet",
    nameBn: "সিলেট",
    lat: 24.8949,
    lng: 91.8687,
    zoom: 9,
    districts: [
      { name: "Sylhet", nameBn: "সিলেট", lat: 24.8949, lng: 91.8687, upazilas: ["Sylhet Sadar", "Beanibazar", "Bishwanath", "Companiganj", "Fenchuganj", "Golapganj", "Gowainghat", "Jaintiapur", "Kanaighat"] },
      { name: "Moulvibazar", nameBn: "মৌলভীবাজার", lat: 24.4829, lng: 91.7774, upazilas: ["Moulvibazar Sadar", "Barlekha", "Kamalganj", "Kulaura", "Rajnagar", "Sreemangal"] },
      { name: "Habiganj", nameBn: "হবিগঞ্জ", lat: 24.3749, lng: 91.4155, upazilas: ["Habiganj Sadar", "Ajmiriganj", "Bahubal", "Chunarughat", "Madhabpur", "Nabiganj"] },
      { name: "Sunamganj", nameBn: "সুনামগঞ্জ", lat: 25.0658, lng: 91.3950, upazilas: ["Sunamganj Sadar", "Bishwamvarpur", "Chhatak", "Derai", "Dharmapasha", "Jagannathpur", "Tahirpur"] }
    ]
  },
  {
    name: "Rajshahi",
    nameBn: "রাজশাহী",
    lat: 24.3745,
    lng: 88.6042,
    zoom: 8,
    districts: [
      { name: "Rajshahi", nameBn: "রাজশাহী", lat: 24.3745, lng: 88.6042, upazilas: ["Boalia", "Motihar", "Bagha", "Charghat", "Durgapur", "Godagari", "Paba", "Puthia"] },
      { name: "Bogura", nameBn: "বগুড়া", lat: 24.8465, lng: 89.3776, upazilas: ["Bogura Sadar", "Adamdighi", "Dhunat", "Gabtali", "Sariakandi", "Sherpur", "Shibganj"] },
      { name: "Pabna", nameBn: "পাবনা", lat: 24.0064, lng: 89.2372, upazilas: ["Pabna Sadar", "Atgharia", "Bera", "Bhangura", "Chatmohar", "Ishwardi", "Santhia"] },
      { name: "Sirajganj", nameBn: "সিরাজগঞ্জ", lat: 24.4534, lng: 89.7007, upazilas: ["Sirajganj Sadar", "Belkuchi", "Chauhali", "Kamarkhanda", "Kazipur", "Shahjadpur", "Ullahpara"] },
      { name: "Natore", nameBn: "নাটোর", lat: 24.4206, lng: 89.0003, upazilas: ["Natore Sadar", "Bagatipara", "Baraigram", "Gurudaspur", "Lalpur", "Singra"] },
      { name: "Naogaon", nameBn: "নওগাঁ", lat: 24.7936, lng: 88.9318, upazilas: ["Naogaon Sadar", "Atrai", "Badalgachhi", "Dhamoirhat", "Manda", "Mohadevpur", "Patnitala"] },
      { name: "Chapainawabganj", nameBn: "চাঁপাইনবাবগঞ্জ", lat: 24.5965, lng: 88.2775, upazilas: ["Chapainawabganj Sadar", "Bholahat", "Gomastapur", "Nachole", "Shibganj"] },
      { name: "Joypurhat", nameBn: "জয়পুরহাট", lat: 25.0968, lng: 89.0227, upazilas: ["Joypurhat Sadar", "Akkelpur", "Kalai", "Khetlal", "Panchbibi"] }
    ]
  },
  {
    name: "Khulna",
    nameBn: "খুলনা",
    lat: 22.8456,
    lng: 89.5403,
    zoom: 8,
    districts: [
      { name: "Khulna", nameBn: "খুলনা", lat: 22.8456, lng: 89.5403, upazilas: ["Khulna Sadar", "Sonadanga", "Khalishpur", "Batiaghata", "Dacope", "Dumuria", "Koyra", "Paikgachha"] },
      { name: "Jashore", nameBn: "যশোর", lat: 23.1634, lng: 89.2182, upazilas: ["Jashore Sadar", "Abhaynagar", "Bagherpara", "Chaugachha", "Jhikargachha", "Keshabpur", "Manirampur", "Sharsha"] },
      { name: "Satkhira", nameBn: "সাতক্ষীরা", lat: 22.7185, lng: 89.0705, upazilas: ["Satkhira Sadar", "Assasuni", "Debhata", "Kalaroa", "Kaliganj", "Shyamnagar", "Tala"] },
      { name: "Bagerhat", nameBn: "বাগেরহাট", lat: 22.6516, lng: 89.7859, upazilas: ["Bagerhat Sadar", "Chitalmari", "Fakirhat", "Kachua", "Mollahat", "Mongla", "Morrelganj", "Sarankhola"] },
      { name: "Kushtia", nameBn: "কুষ্টিয়া", lat: 23.9013, lng: 89.1205, upazilas: ["Kushtia Sadar", "Bheramara", "Daulatpur", "Khoksa", "Kumarkhali", "Mirpur"] },
      { name: "Jhenaidah", nameBn: "ঝিনাইদহ", lat: 23.5448, lng: 89.1539, upazilas: ["Jhenaidah Sadar", "Harinakunda", "Kaliganj", "Kotchandpur", "Maheshpur", "Shailkupa"] },
      { name: "Chuadanga", nameBn: "চুয়াডাঙ্গা", lat: 23.6402, lng: 88.8418, upazilas: ["Chuadanga Sadar", "Alamdanga", "Damurhuda", "Jibannagar"] },
      { name: "Magura", nameBn: "মাগুরা", lat: 23.4873, lng: 89.4199, upazilas: ["Magura Sadar", "Mohammadpur", "Shalikha", "Sreepur"] },
      { name: "Meherpur", nameBn: "মেহেরপুর", lat: 23.7622, lng: 88.6318, upazilas: ["Meherpur Sadar", "Gangni", "Mujibnagar"] },
      { name: "Narail", nameBn: "নড়াইল", lat: 23.1725, lng: 89.5127, upazilas: ["Narail Sadar", "Kalia", "Lohagara"] }
    ]
  },
  {
    name: "Barishal",
    nameBn: "বরিশাল",
    lat: 22.7010,
    lng: 90.3535,
    zoom: 9,
    districts: [
      { name: "Barishal", nameBn: "বরিশাল", lat: 22.7010, lng: 90.3535, upazilas: ["Barishal Sadar", "Agailjhara", "Babuganj", "Bakerganj", "Banaripara", "Gaurnadi", "Mehendiganj", "Wazirpur"] },
      { name: "Patuakhali", nameBn: "পটুয়াখালী", lat: 22.3596, lng: 90.3299, upazilas: ["Patuakhali Sadar", "Bauphal", "Dashmina", "Galachipa", "Kalapara", "Kuakata", "Mirzaganj"] },
      { name: "Bhola", nameBn: "ভোলা", lat: 22.6859, lng: 90.6482, upazilas: ["Bhola Sadar", "Borhanuddin", "Char Fasson", "Daulatkhan", "Lalmohan", "Manpura", "Tazumuddin"] },
      { name: "Pirojpur", nameBn: "পিরোজপুর", lat: 22.5841, lng: 89.9720, upazilas: ["Pirojpur Sadar", "Bhandaria", "Kawkhali", "Mathbaria", "Nazirpur", "Nesarabad"] },
      { name: "Jhalokati", nameBn: "ঝালকাঠি", lat: 22.6406, lng: 90.1987, upazilas: ["Jhalokati Sadar", "Kathalia", "Nalchity", "Rajapur"] },
      { name: "Barguna", nameBn: "বরগুনা", lat: 22.1508, lng: 90.1264, upazilas: ["Barguna Sadar", "Amtali", "Bamna", "Betagi", "Patharghata", "Taltali"] }
    ]
  },
  {
    name: "Rangpur",
    nameBn: "রংপুর",
    lat: 25.7439,
    lng: 89.2752,
    zoom: 8,
    districts: [
      { name: "Rangpur", nameBn: "রংপুর", lat: 25.7439, lng: 89.2752, upazilas: ["Rangpur Sadar", "Badarganj", "Gangachhara", "Kaunia", "Mithapukur", "Pirgachha", "Pirganj", "Taraganj"] },
      { name: "Dinajpur", nameBn: "দিনাজপুর", lat: 25.6217, lng: 88.6355, upazilas: ["Dinajpur Sadar", "Birampur", "Birganj", "Bochaganj", "Chirirbandar", "Fulbari", "Ghoraghat", "Parbatipur"] },
      { name: "Kurigram", nameBn: "কুড়িগ্রাম", lat: 25.8054, lng: 89.6362, upazilas: ["Kurigram Sadar", "Bhurungamari", "Chilmari", "Nageshwari", "Rajarhat", "Ulipur"] },
      { name: "Gaibandha", nameBn: "গাইবান্ধা", lat: 25.3288, lng: 89.5281, upazilas: ["Gaibandha Sadar", "Fulchhari", "Gobindaganj", "Palashbari", "Sadullapur", "Sundarganj"] },
      { name: "Lalmonirhat", nameBn: "লালমনিরহাট", lat: 25.9923, lng: 89.2847, upazilas: ["Lalmonirhat Sadar", "Aditmari", "Hatibandha", "Kaliganj", "Patgram"] },
      { name: "Nilphamari", nameBn: "নীলফামারী", lat: 25.9318, lng: 88.8560, upazilas: ["Nilphamari Sadar", "Dimla", "Domar", "Jaldhaka", "Kishoreganj", "Saidpur"] },
      { name: "Panchagarh", nameBn: "পঞ্চগড়", lat: 26.3411, lng: 88.5542, upazilas: ["Panchagarh Sadar", "Atwari", "Boda", "Debiganj", "Tetulia"] },
      { name: "Thakurgaon", nameBn: "ঠাকুরগাঁও", lat: 26.0337, lng: 88.4617, upazilas: ["Thakurgaon Sadar", "Baliadangi", "Haripur", "Pirganj", "Ranisankail"] }
    ]
  },
  {
    name: "Mymensingh",
    nameBn: "ময়মনসিংহ",
    lat: 24.7471,
    lng: 90.4203,
    zoom: 9,
    districts: [
      { name: "Mymensingh", nameBn: "ময়মনসিংহ", lat: 24.7471, lng: 90.4203, upazilas: ["Mymensingh Sadar", "Bhaluka", "Fulbaria", "Gaffargaon", "Gauripur", "Haluaghat", "Ishwarganj", "Muktagachha", "Trishal"] },
      { name: "Jamalpur", nameBn: "জামালপুর", lat: 24.9375, lng: 89.9378, upazilas: ["Jamalpur Sadar", "Bakshiganj", "Dewanganj", "Islampur", "Madarganj", "Melandaha", "Sarishabari"] },
      { name: "Netrokona", nameBn: "নেত্রকোণা", lat: 24.8703, lng: 90.7279, upazilas: ["Netrokona Sadar", "Atpara", "Barhatta", "Durgapur", "Kalmakanda", "Kendua", "Madan", "Mohanganj"] },
      { name: "Sherpur", nameBn: "শেরপুর", lat: 25.0205, lng: 90.0153, upazilas: ["Sherpur Sadar", "Jhenaigati", "Nakla", "Nalitabari", "Sreebardi"] }
    ]
  }
];

export const ALL_DISTRICTS: (DistrictInfo & { division: string; divisionBn: string })[] =
  BANGLADESH_DIVISIONS.flatMap((div) =>
    div.districts.map((dist) => ({
      ...dist,
      division: div.name,
      divisionBn: div.nameBn
    }))
  );

export function getDistrictsForDivision(divisionName: string) {
  return BANGLADESH_DIVISIONS.find((d) => d.name === divisionName)?.districts ?? [];
}

export const BANGLADESH_BOUNDS = {
  center: { lat: 23.685, lng: 90.3563 },
  minLat: 20.55,
  maxLat: 26.65,
  minLng: 88.0,
  maxLng: 92.75
};

export function isWithinBangladeshBounds(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return false;
  }
  return (
    lat >= BANGLADESH_BOUNDS.minLat &&
    lat <= BANGLADESH_BOUNDS.maxLat &&
    lng >= BANGLADESH_BOUNDS.minLng &&
    lng <= BANGLADESH_BOUNDS.maxLng
  );
}
