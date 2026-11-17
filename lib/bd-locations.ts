export const DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura",
  "Brahmanbaria", "Chandpur", "Chapainawabganj", "Chattogram", "Chuadanga",
  "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni",
  "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna",
  "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat",
  "Madaripur", "Magura", "Manikganj", "Meherpur", "Moulvibazar",
  "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj",
  "Narsingdi", "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna",
  "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi",
  "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur", "Sirajganj",
  "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];

// Dhaka Metropolitan Area
export const DHAKA_METRO_AREAS = [
  "Adabor", "Azimpur", "Badda", "Banani", "Banasree", "Bangshal",
  "Baridhara", "Bashundhara", "Bimanbandar", "Cantonment", "Chawkbazar",
  "Dakshinkhan", "Darus Salam", "Demra", "Dhanmondi", "Farmgate",
  "Gendaria", "Gulshan", "Hazaribagh", "Jatrabari", "Kadamtali", "Kafrul",
  "Kalabagan", "Kamrangirchar", "Khilgaon", "Khilkhet", "Kotwali",
  "Lalbagh", "Malibagh", "Mirpur", "Moghbazar", "Mohammadpur", "Motijheel",
  "Mugda", "New Market", "Pallabi", "Paltan", "Ramna", "Rampura",
  "Sabujbagh", "Shah Ali", "Shahbagh", "Sher-e-Bangla Nagar", "Shyampur",
  "Sutrapur", "Tejgaon", "Turag", "Uttara", "Uttarkhan", "Vatara",
];

// Dhaka District-er baki ongsho (metropolitan-er baire)
export const DHAKA_OTHER_AREAS = [
  "Savar", "Keraniganj", "Dhamrai", "Dohar", "Nawabganj",
  "Other area in Dhaka District",
];

export type ZoneCode = "dhaka_metro" | "dhaka_district" | "rest_of_bd";

export function zoneFor(district: string, area: string): ZoneCode | null {
  if (!DISTRICTS.includes(district)) return null;
  if (district !== "Dhaka") return "rest_of_bd";
  if (DHAKA_METRO_AREAS.includes(area)) return "dhaka_metro";
  if (DHAKA_OTHER_AREAS.includes(area)) return "dhaka_district";
  return null;
}