export interface Client {
  name: string;
  /** "City, ST". Empty until we know it. */
  location: string;
  /** Left out until we have a location; the map skips these. */
  lat?: number;
  lng?: number;
}

// Clients sorted alphabetically by name
export const clients: Client[] = [
  { name: "Alpharetta High School", location: "Alpharetta, GA", lat: 34.0754, lng: -84.2941 },
  { name: "Antelope High School", location: "Antelope, CA", lat: 38.7141, lng: -121.3605 },
  { name: "Apollo Marching Theater", location: "Huntsville, AL", lat: 34.7304, lng: -86.5861 },
  { name: "Arsenal Drum & Bugle Corps", location: "El Paso, TX", lat: 31.7619, lng: -106.4850 },
  { name: "Batesburg-Leesville High School", location: "Batesburg-Leesville, SC", lat: 33.9071, lng: -81.5368 },
  { name: "Benjamin Russell High School", location: "Alexander City, AL", lat: 32.9440, lng: -85.9539 },
  { name: "Blue Stars Drum & Bugle Corps", location: "La Crosse, WI", lat: 43.8014, lng: -91.2396 },
  { name: "Byrnes High School Winter Guard", location: "Duncan, SC", lat: 34.9379, lng: -82.1440 },
  { name: "Charles Towne Independent Winter Guard", location: "Charleston, SC", lat: 32.7765, lng: -79.9311 },
  { name: "Clinton High School", location: "Clinton, SC", lat: 34.4726, lng: -81.8807 },
  { name: "Columbine High School", location: "Columbine, CO", lat: 39.5878, lng: -105.0694 },
  { name: "Dorman High School", location: "Roebuck, SC", lat: 34.8787, lng: -81.9662 },
  { name: "Dreher High School", location: "Columbia, SC", lat: 34.0007, lng: -81.0348 },
  { name: "East Forsyth High School", location: "Kernersville, NC", lat: 36.1199, lng: -80.0737 },
  { name: "Eastside High School", location: "Taylors, SC", lat: 34.9207, lng: -82.2968 },
  { name: "Emory & Henry University", location: "Emory, VA", lat: 36.7732, lng: -81.8326 },
  { name: "Fort Payne High School Winter Guard", location: "Fort Payne, AL", lat: 34.4443, lng: -85.7197 },
  { name: "Gilbert High School", location: "Gilbert, SC", lat: 33.9218, lng: -81.4287 },
  { name: "Greene County Tech High School", location: "Paragould, AR", lat: 36.0564, lng: -90.4873 },
  { name: "Greenville High School", location: "Greenville, SC", lat: 34.8526, lng: -82.3940 },
  { name: "Greenwood High School", location: "Greenwood, SC", lat: 34.1954, lng: -82.1618 },
  { name: "Hartsville High School", location: "Hartsville, SC", lat: 34.3740, lng: -80.0734 },
  { name: "Houston County High School", location: "Warner Robins, GA", lat: 32.6140, lng: -83.6252 },
  { name: "Indian Land High School", location: "Lancaster, SC", lat: 34.6865, lng: -80.8901 },
  { name: "Jones County High School", location: "Gray, GA", lat: 33.0096, lng: -83.5338 },
  { name: "Landrum High School", location: "Landrum, SC", lat: 35.1751, lng: -82.1893 },
  { name: "Lexington High School", location: "Lexington, SC", lat: 33.9815, lng: -81.2362 },
  { name: "Lugoff-Elgin High School", location: "Lugoff-Elgin, SC", lat: 34.2271, lng: -80.6892 },
  { name: "Marvin Ridge High School", location: "Waxhaw, NC", lat: 34.9846, lng: -80.7926 },
  { name: "Middle Creek High School", location: "Apex, NC", lat: 35.6604, lng: -78.7631 },
  { name: "New Bern High School", location: "New Bern, NC", lat: 35.1085, lng: -77.0441 },
  { name: "Northgate High School", location: "Newnan, GA", lat: 33.3807, lng: -84.7997 },
  { name: "Northwestern High School", location: "Rock Hill, SC", lat: 34.9390, lng: -81.0620 },
  { name: "Ola High School", location: "McDonough, GA", lat: 33.4473, lng: -84.1469 },
  { name: "Pelham High School", location: "Pelham, AL", lat: 33.2857, lng: -86.8094 },
  { name: "Pequannock Township High School", location: "Pompton Plains, NJ", lat: 40.9662, lng: -74.3001 },
  { name: "Rock Canyon High School", location: "Littleton, CO", lat: 39.5500, lng: -104.9883 },
  { name: "Strom Thurmond High School", location: "Johnston, SC", lat: 33.8321, lng: -81.8007 },
  { name: "Swansea High School", location: "Swansea, SC", lat: 33.7382, lng: -81.0987 },
  { name: "Travelers Rest High School", location: "Travelers Rest, SC", lat: 34.9657, lng: -82.4401 },
  { name: "Trinity High School", location: "Euless, TX", lat: 32.8371, lng: -97.0820 },
  { name: "Valley Center High School", location: "Valley Center, KS", lat: 37.8342, lng: -97.3703 },
  { name: "Valley View High School", location: "Jonesboro, AR", lat: 35.8423, lng: -90.7043 },
  { name: "West Oak High School", location: "Westminster, SC", lat: 34.6648, lng: -83.0963 },
  { name: "Westside High School", location: "Anderson, SC", lat: 34.5034, lng: -82.6501 },
  { name: "White Oak High School", location: "Jacksonville, NC", lat: 34.7541, lng: -77.4302 },
  { name: "Yorktown High School", location: "Arlington, VA", lat: 38.9031, lng: -77.1372 },
];
