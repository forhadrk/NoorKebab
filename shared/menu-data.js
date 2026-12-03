/* Noor's Kebab & Pizza House — shared business info and menu.
   Used by design-2, design-3 and design-4. Edit prices here once. */
const SHOP = {
  name: "Noor's Kebab & Pizza House",
  address1: "Shop 8/395 Warton Rd",
  address2: "Canning Vale WA 6155",
  centre: "Amherst Commercial Centre",
  phone: "(08) 9310 4036",
  tel: "0893104036",
  hours: "Open 7 days · 10:30am – 9pm",
  rating: "4.3",
  reviews: 64,
  maps: "https://www.google.com/maps/search/Noor's+Kebab+%26+Pizza+House+Canning+Vale",
  uber: "https://www.ubereats.com/au/search?q=Noor%27s%20Kebab%20%26%20Pizza%20House",
  doordash: "https://www.doordash.com/en-AU/search/store/Noor%27s%20Kebab%20%26%20Pizza%20House/"
};

const EXTRAS = "Extras $1.50 each: jalapeños, olives, pineapple, tabouli, egg, cheese, hommus. Add them in your order notes.";

const _KEBAB = [["Salad",14],["The Lot",16.5],["Double Meat",17.5],["Double Meat The Lot",20]];
const _BOX = [["Regular",16],["Large",20],["Family",60]];

const MENU = [
  {id:"kebabs", cat:"Kebabs", icon:"🥙", note:"Wrapped fresh to order", extras:true, items:[
    {n:"Chicken Kebab", o:_KEBAB},
    {n:"Doner Kebab", o:_KEBAB, hot:true},
    {n:"Mixed Kebab", o:_KEBAB},
    {n:"Steak Kebab", o:[["Salad",16],["The Lot",18.5],["Double Meat",19.5],["Double Meat The Lot",22]]},
    {n:"Falafel Kebab", o:[["Salad",13],["The Lot",15.5]], veg:true},
    {n:"Vegie Kebab", o:[["Salad",11],["The Lot",13.5]], veg:true},
    {n:"Chip Kebab", o:[["Salad",12],["The Lot",14.5]], veg:true}
  ]},
  {id:"box", cat:"Meat Box", icon:"🍟", note:"Meat, chips & sauce", extras:true, items:[
    {n:"Chicken Meat Box", o:_BOX},
    {n:"Lamb Meat Box", o:_BOX},
    {n:"Mixed Meat Box", o:_BOX, hot:true},
    {n:"Meat Box The Lot", d:"With egg & cheese", o:[["Regular",19],["Large",24],["Family",65]]}
  ]},
  {id:"pizza", cat:"Pizza", icon:"🍕", note:"Mozzarella & Edam on homemade tomato sauce", items:[
    {n:"Supreme Pizza", d:"Everything on the bench", p:22, hot:true},
    {n:"Meat Lovers Pizza", d:"Smokey beef, salami, Italian sausage, chicken, cheese", p:20},
    {n:"Doner Pizza", d:"Doner meat & cheese", p:20},
    {n:"Chicken Pizza", d:"Grilled chicken, tomato, capsicum, onion", p:20},
    {n:"Hot & Spicy Pizza", d:"Hot pepperoni, hot salami, onion, olives, jalapeño", p:20},
    {n:"Mexicana Pizza", d:"Minced beef, jalapeño, onion, capsicum, tomato", p:20},
    {n:"Hawaiian Pizza", d:"Salami, pineapple, cheese", p:20},
    {n:"Pepperoni Pizza", d:"Pepperoni & cheese", p:20},
    {n:"Vegetarian Pizza", d:"Mixed vegetables, mushroom, olives", p:18, veg:true},
    {n:"Margarita Pizza", d:"Cheese & tomato sauce", p:18, veg:true}
  ]},
  {id:"pide", cat:"Pide", icon:"🍞", note:"Turkish boat-shaped flatbread", items:[
    {n:"Kusbasi Pide", d:"Lamb, spinach & cheese", p:18},
    {n:"Sucuklu Pide", d:"Turkish salami, egg & cheese", p:18},
    {n:"Samsun Pide", d:"Minced beef & cheese", p:18},
    {n:"Chicken Pide", d:"Chicken, spinach & cheese", p:18},
    {n:"Chicken & Cheese Pide", p:18},
    {n:"Spinach & Feta Pide", p:17, veg:true},
    {n:"Vegetarian Pide", d:"Mixed veges, olives, mushrooms, spinach & cheese", p:17, veg:true},
    {n:"Egg & Cheese Pide", p:17, veg:true}
  ]},
  {id:"gozleme", cat:"Gözleme", icon:"🥞", note:"Hand-rolled & griddled", items:[
    {n:"Chicken Gözleme", d:"Chicken, spinach & cheese", p:17},
    {n:"Lamb Gözleme", d:"Lamb, spinach & cheese", p:17},
    {n:"Salami Gözleme", d:"Salami, spinach & cheese", p:17},
    {n:"Spinach & Fetta Gözleme", p:16, veg:true}
  ]},
  {id:"meals", cat:"Plates & Salads", icon:"🍽️", note:"Meat, chips, salad, bread & sauce", extras:true, items:[
    {n:"Chicken or Lamb Plate", p:21},
    {n:"Mixed Meat Plate", p:21},
    {n:"Falafel Plate", p:20, veg:true},
    {n:"Warm Chicken or Doner Salad", p:18},
    {n:"Mixed Meat Salad", p:18}
  ]},
  {id:"fish", cat:"Fish & Chips", icon:"🐟", items:[
    {n:"Fish & Chips", p:18},
    {n:"Fish, Chips & Salad", p:18},
    {n:"Seafood Basket & Chips", p:18},
    {n:"5 Nuggets & Chips", p:13}
  ]},
  {id:"sides", cat:"Sides", icon:"🥔", items:[
    {n:"Chips", o:[["Regular",7],["Large",10]], veg:true},
    {n:"Cheesy Chips", o:[["Regular",8],["Large",11]], veg:true},
    {n:"Garlic Bread", p:5, veg:true},
    {n:"Long Turkish Bread", p:5, veg:true},
    {n:"Turkish Roll", p:2.5, veg:true}
  ]}
];

/* Every item as a list of [sizeLabel, price] (single-price items get [["", p]]) */
function sizesOf(item){ return item.o || [["", item.p]]; }
function fromPrice(item){ return Math.min(...sizesOf(item).map(s => s[1])); }
