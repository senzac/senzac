import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const pairs = [
  // ---- Admin login
  ["Email ar password dao.", "Please enter your email and password."],
  ["Email ba password thik na.", "Email or password is incorrect."],
  ["Ei account-e admin access nei.", "This account does not have admin access."],

  // ---- Common
  ["Template ID thik na.", "Invalid template ID."],
  ["Product ID thik na.", "Invalid product ID."],
  ["Order ID thik na.", "Invalid order ID."],
  ["ID thik na.", "Invalid ID."],
  ["Image URL thik na.", "Invalid image URL."],
  ["Status thik na.", "Invalid status."],
  ["Unit thik na.", "Invalid unit."],
  ["Chart thik na.", "Invalid chart."],
  ["Color thik na.", "Invalid color."],
  ["Link type thik na.", "Invalid link type."],
  ["Product thik na.", "Invalid product."],
  ["Discount type thik na.", "Invalid discount type."],
  ["Expiry date thik na.", "Invalid expiry date."],
  ["Contact email thik na.", "Invalid contact email."],
  ["Related product thik na.", "Invalid related product."],
  ["Product save hoy ni: ", "Could not save the product: "],
  ["Order save hoy ni: ", "Could not save the order: "],
  ["Image upload hoy ni: ", "Image upload failed: "],
  ["Save hoy ni: ", "Could not save: "],
  ["Delete hoy ni: ", "Could not delete: "],
  ["Update hoy ni: ", "Could not update: "],
  ["Kichu ekta bhul hoyeche.", "Something went wrong."],
  ["Size chart save hoyeche.", "Size chart saved."],
  ["Template save hoyeche.", "Template saved."],
  ["Save hoyeche.", "Saved."],
  ['" save hoyeche.', '" saved.'],
  ["Shudhu JPG, PNG ba WEBP image dao.", "Only JPG, PNG or WEBP images are allowed."],
  ["Image 5MB-er choto hote hobe.", "Image must be smaller than 5MB."],
  ["(bodlate chaile notun dao)", "(upload a new one to replace)"],
  ["Slug (URL-er naam, khali rakhle naam theke hobe)", "Slug (URL name, generated from the name if left empty)"],
  ["Slug (URL-er naam)", "Slug (URL name)"],
  ["Ei slug already ache. Onno slug dao.", "This slug is already in use. Please choose another."],
  ["Ei slug already ache.", "This slug is already in use."],
  ["Slug banano jachche na. English-e naam ba slug dao.", "Could not create a slug. Please enter a name or slug in English."],
  ["Slug banano jachche na.", "Could not create a slug."],
  ["Select koro", "Select..."],
  ["Active (shop-e dekhabe)", "Active (visible in the shop)"],
  ["Active (homepage-e dekhabe)", "Active (visible on the homepage)"],

  // ---- Products
  ["Product-er naam dao.", "Please enter the product name."],
  ["Price thik moto dao.", "Please enter a valid price."],
  ["Discount price, normal price-er cheye kom hote hobe.", "Discount price must be lower than the regular price."],
  ["Front ar Back duita image-i dao.", "Please add both a front and a back image."],
  ["Ei product archive korben? Shop theke soriye jabe.", "Archive this product? It will be removed from the shop."],
  ["Ekhono kono product nei.", "No products yet."],

  // ---- Variants
  ["Ekhono kono variant nei. Niche theke add koro.", "No variants yet. Add one below."],
  ["Size select ba add koro.", "Please select or add a size."],
  ["Color select ba add koro.", "Please select or add a color."],
  ["Size dao (jemon M).", "Please enter a size (e.g. M)."],
  ["Color dao (jemon Black).", "Please enter a color (e.g. Black)."],
  ["SKU dao (jemon TEE-M-BLK).", "Please enter a SKU (e.g. TEE-M-BLK)."],
  ["Stock 0 ba tar beshi purno songkha hote hobe.", "Stock must be a whole number, 0 or more."],
  ["Ei SKU ba ei size + color already ache.", "This SKU or size + color combination already exists."],

  // ---- Delete confirms
  [" delete korben? Product-er chart bodlabe na.", " will be deleted. Charts already applied to products will not change. Continue?"],
  [" delete korben? Product delete hobe na, shudhu collection theke soriye jabe.", " will be deleted. Products are not deleted, only removed from this collection. Continue?"],
  ["Ei banner delete korben?", "Delete this banner?"],
  [" delete korben?", " will be deleted. Continue?"],

  // ---- Size charts
  ["Ei product-er nijer size chart. Template theke load kore ekhane", "This product's own size chart. If you load a template and edit it here,"],
  ["bodlale shudhu ei product-er chart bodlabe.", "only this product's chart changes."],
  ["Kono template nei", "No templates yet"],
  ["Template theke load koro", "Load from template"],
  ["Ekhon-er size chart bodle jabe. Template load korben?", "This will replace the current size chart. Load the template?"],
  [" load hoyeche. Ekhon bodlate paro, tarpor Save koro.", " loaded. You can edit it now, then click Save."],
  ["Template-er naam (jemon Oversized Tee):", "Template name (e.g. Oversized Tee):"],
  ["Kom-pokkhe ekta column dao (jemon Chest).", "Please add at least one column (e.g. Chest)."],
  ["Beshi column ba row dewa hoyeche.", "Too many columns or rows."],
  ["Protita column-er naam dao (30 akkhor porjonto).", "Every column needs a name (up to 30 characters)."],
  ["Protita row-e size dao (10 akkhor porjonto).", "Every row needs a size (up to 10 characters)."],
  ["Row-er value column-er songe mile ni.", "Row values do not match the columns."],
  ["Value 20 akkhor-er beshi hote parbe na.", "Values can be at most 20 characters."],
  ["Template-er naam dao.", "Please enter a template name."],
  ["Naam 60 akkhor-er moddhe dao.", "Name must be 60 characters or fewer."],
  ["Kom-pokkhe ekta size row dao.", "Please add at least one size row."],
  ["Ei naam-e template already ache.", "A template with this name already exists."],
  ["Template naam", "Template name"],
  ["Ekhono kono template nei.", "No templates yet."],
  ["Ekbar template banao, tarpor jekono product-er edit page theke load", "Create a template once, then load it from any product's edit page."],
  ["koro. Product-e load korar por seta shudhu oi product-er nijer chart.", "After loading, it becomes that product's own chart."],

  // ---- Collections
  ["Collection-er naam dao.", "Please enter the collection name."],
  ["Collection pai ni.", "Collection not found."],
  ["Ekhono kono collection nei.", "No collections yet."],
  ["Collection banao", "Create a collection"],
  [">Naam</th>", ">Name</th>"],
  ["Naam *", "Name *"],

  // ---- Banners
  ["Banner image dao.", "Please add a banner image."],
  ["Link-er jonno ekta select koro.", "Please select where the banner should link to."],
  ["Select kora item pawa jay ni.", "The selected item was not found."],
  ["Banner pai ni.", "Banner not found."],
  ["Size: 1920 x 840 px (wide) bhalo. Text image-er bhitore na dewai bhalo.", "Recommended size: 1920 x 840 px (wide). It is best not to put text inside the image."],
  ["Click korle kothay jabe", "Where should it link to?"],
  ["Kothao na", "Nowhere"],
  ["Ekta collection-e", "A collection"],
  ["Ekta product-e", "A product"],
  ["Kono link nei", "No link"],
  ["Ekhono kono banner nei.", "No banners yet."],
  ["Homepage-er upor-er slider. Banner-er upor kono lekha dekhano hoy na.", "The slider at the top of the homepage. No text is shown over banners."],
  ["Order bodlate &uarr; &darr; use koro.", "Use &uarr; &darr; to change the order."],

  // ---- Bundles
  ["Quantity 2 theke 20-er moddhe dao.", "Quantity must be between 2 and 20."],
  ["Total price thik moto dao.", "Please enter a valid total price."],
  ["Ei quantity-r active offer already ache.", "An active offer for this quantity already exists."],
  ["Koyta T-shirt (quantity) *", "Number of T-shirts (quantity) *"],
  ["Naam (optional)", "Name (optional)"],
  ["Kon product-e kaj korbe", "Applies to"],
  ["Shob product (general offer)", "All products (general offer)"],
  ["Shudhu: {p.name}", "Only: {p.name}"],
  ["Shob product", "All products"],
  ["Ekhono kono bundle offer nei.", "No bundle offers yet."],
  ["Jemon 2-ta nile Tk 800, 3-ta nile Tk 1100. &quot;Shob product&quot;", "For example: 2 for Tk 800, 3 for Tk 1100. An &quot;All products&quot;"],
  ["offer cart-er shob T-shirt-e kaj kore. Kono product-er nijer offer", "offer applies to every T-shirt in the cart. If a product has its own offer,"],
  ["thakle oi product-e shudhu seta-i kaj kore.", "only that offer applies to that product."],

  // ---- Coupons
  ["Code 3-30 akkhor, shudhu A-Z, 0-9, - ar _.", "Code must be 3-30 characters: A-Z, 0-9, - and _ only."],
  ["Discount value 0-er cheye beshi hote hobe.", "Discount value must be greater than 0."],
  ["Percentage 100-er beshi hote parbe na.", "Percentage cannot be more than 100."],
  ["Minimum order amount thik moto dao.", "Please enter a valid minimum order amount."],
  ["Usage limit 1 ba beshi purno songkha.", "Usage limit must be a whole number, 1 or more."],
  ["Per-customer limit 1 ba beshi purno songkha.", "Per-customer limit must be a whole number, 1 or more."],
  ["Ei code already ache.", "This code already exists."],
  ["Ei coupon already use hoyeche. Delete na kore Active tik tule dao.", "This coupon has already been used. Deactivate it instead of deleting."],
  ["Khali = unlimited", "Empty = unlimited"],
  ["Ekhono kono coupon nei.", "No coupons yet."],

  // ---- Shipping
  ["Charge thik moto dao.", "Please enter a valid charge."],
  ["3-ta zone-er charge ekhan theke bodlano jabe. Checkout-e customer-er", "Change the charge for each of the 3 delivery zones here. At checkout, the"],
  ["address onujayi ei charge apni apni boshbe.", "right charge is applied automatically based on the customer's address."],

  // ---- Payment
  [" instruction 500 akkhor-er moddhe dao.", " instructions must be 500 characters or fewer."],
  [" chalu korte hole thik number dao (01XXXXXXXXX).", " needs a valid number to be enabled (01XXXXXXXXX)."],
  ["Kom-pokkhe ekta payment method chalu rakho.", "Keep at least one payment method enabled."],
  ["{title} chalu", "Enable {title}"],
  ["Cash on Delivery chalu", "Enable Cash on Delivery"],
  ["Customer-ke instruction", "Instructions for the customer"],
  ["Send Money korun, tarpor Transaction ID likhun.", "Send Money to this number, then enter the Transaction ID."],
  ["bKash/Nagad number customer checkout-e dekhbe. Customer Transaction ID", "The bKash/Nagad number is shown to customers at checkout. When a customer enters a Transaction ID,"],
  ["dile order &quot;Payment Verification&quot; hishebe ashbe. Apni", "the order appears as &quot;Payment Verification&quot;. The order"],
  ["verify kore approve korle tobei order confirm hobe.", "is confirmed only after you verify and approve the payment."],

  // ---- Settings
  [" link http:// ba https:// diye shuru hote hobe.", " link must start with http:// or https://."],
  ["Khali rakhle footer-e oi link dekhabe na.", "Empty links are not shown in the footer."],
  ["Plain text likho. Khali line diye paragraph alada koro. Khali rakhle", "Write plain text. Leave a blank line between paragraphs. Starter text is provided for each page;"],
  ["page-e &quot;coming soon&quot; dekhabe. Policy publish korar age nijer", "review and edit it to match your own business rules"],
  ["business-er niyom onujayi likho.", "before you go live."],
  ["Pages (footer link-er page)", "Pages (linked from the footer)"],

  // ---- Orders
  ["Cancelled/rejected order abar chalu kora jay na.", "A cancelled or rejected order cannot be reopened."],
  ["Kono order pawa jay ni.", "No orders found."],
  ["Order ID, phone, naam", "Order ID, phone, name"],
  ["Shob status", "All statuses"],
  ["Shob payment", "All payments"],
  ["Payment verify kora hoyeche? Order Confirmed hobe.", "Have you verified this payment? The order will be marked Confirmed."],
  ["Reject-er karon (optional). Order cancel hobe, stock ferot jabe:", "Reason for rejecting (optional). The order will be cancelled and stock returned:"],
  ["Order cancel korben? Stock ferot jabe.", "Cancel this order? Stock will be returned."],
  ["Payment verify koro", "Verify payment"],
  ["bKash/Nagad app-e Transaction ID ar amount mililey Approve koro.", "Approve only if the Transaction ID and amount match in your bKash/Nagad app."],
  ["Status bodlao", "Update status"],
  ["Notun status select koro", "Select a new status"],
  ["Note (optional, customer-ke dekhano jete pare)", "Note (optional, may be shown to the customer)"],
  ["Ei order {STATUS_LABELS[status]}. Stock ferot deya hoyeche, ar bodlano", "This order is {STATUS_LABELS[status]}. Stock has been returned and the order cannot be changed."],
  ["jabe na.", ""],

  // ---- Customers
  ["Phone, naam ba email", "Phone, name or email"],
  ["Kono customer pawa jay ni.", "No customers found."],
  ["Load hoy ni. Migration 011 SQL run kora hoyeche kina dekho.", "Could not load. Check that the migration 011 SQL has been run."],
  ["Jara order korechhe (phone number onujayi). &quot;Registered&quot; mane", "People who have placed orders (grouped by phone number). &quot;Registered&quot; means"],
  ["account diye login kore order koreche.", "they ordered while logged in to an account."],

  // ---- Inventory
  ["Kono variant pawa jay ni.", "No variants found."],
  ["Variant onujayi stock. Stock 0 theke bariye Save korle &quot;Notify", "Stock per variant. When you raise stock from 0 and click Save, customers who requested &quot;Notify"],
  ["me&quot; dewa customer-ra email pabe.", "me&quot; will receive an email."],

  // ---- Related products and color images
  ["Maximum 12-ta related product dewa jabe.", "You can select up to 12 related products."],
  ["Product add koro", "Add a product"],
  ["Product page-er niche ei product-gulo dekhabe. Kichu na dile latest 4-ta", "These products are shown below the product page. If you select none, the latest 4"],
  ["automatic dekhabe.", "products are shown automatically."],
  ["Kom-pokkhe ekta image dao.", "Please add at least one image."],
  ["-er alada image muchbe? Product-er main image dekhabe.", "'s custom images will be removed. The main product image will be shown instead. Continue?"],
  ["Protita color-er alada front/back chhobi. Customer oi color select korle", "Separate front/back images for each color. Customers see these when they select"],
  ["ei chhobi dekhabe. Na dile product-er main chhobi dekhabe.", "that color. If none are set, the main product image is shown."],

  // ---- Dashboard
  ["Sales hishab: cancelled, rejected ar returned order bad diye.", "Sales exclude cancelled, rejected and returned orders."],
  ["Shob somoy Bangladesh time.", "All times are Bangladesh time."],
  [" payment verification baki", " payments waiting for verification"],
  [" notun order (COD) confirm korte baki", " new orders (COD) waiting for confirmation"],
  [" variant-er stock kom (5 ba kom)", " variants with low stock (5 or fewer)"],
  ["Low stock (5 ba kom)", "Low stock (5 or fewer)"],
  ["Payment verified ba COD delivered", "Payment verified or COD delivered"],
  ["Verification baki ba COD baki", "Awaiting verification or COD"],
  ["Shob somoyer gorpora", "All-time average"],
  ["Ei somoyer total: ", "Total for this period: "],
  ["Table dekho", "Show table"],
  ["Ekhono kono order nei.", "No orders yet."],
  ["Ekhono kono sale nei.", "No sales yet."],
  ["Ekhono kono coupon use hoy ni.", "No coupons have been used yet."],
  ["Discount diyechi", "Discount given"],
  ["Shob stock thik ache.", "All stock levels are fine."],
  ["Dashboard data load hoy ni. Migration 009 SQL Supabase-e run kora hoyeche kina dekho.", "Could not load dashboard data. Check that the migration 009 SQL has been run in Supabase."],

  // ---- Customer side
  ["Price load hoy ni. Page refresh koro.", "Could not load prices. Please refresh the page."],
  ["Sold out ba unavailable item remove korle checkout kora jabe.", "Please remove sold out or unavailable items to continue to checkout."],
];

pairs.sort((a, b) => b[0].length - a[0].length);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === "node_modules" || name === ".next") continue;
      walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name)) {
      out.push(p);
    }
  }
  return out;
}

const files = ["app", "components", "lib"].flatMap((d) => walk(d));

let changedFiles = 0;
let total = 0;

for (const file of files) {
  const before = readFileSync(file, "utf8");
  let text = before;
  for (const [find, repl] of pairs) {
    if (!text.includes(find)) continue;
    const parts = text.split(find);
    total += parts.length - 1;
    text = parts.join(repl);
  }
  if (text !== before) {
    writeFileSync(file, text);
    changedFiles++;
    console.log("updated", file);
  }
}

console.log(`\n${total} text bodlano hoyeche, ${changedFiles} file-e.\n`);

// Ja bodlano jay ni, seigulo dekhao
const hint =
  /\b(koro|korbe|korun|korle|kora|dao|hoy|hoyeche|hobe|hote|ache|nei|jabe|dekhabe|dekhbe|thik|bhul|ekhono|ekhane|jonno|onujayi|ferot|bodlao|bodle|shob|kono|pawa|muche|diye|theke|tarpor|ekta|alada|niche|upor|sathe|jodi|nijer|khali|rakhle|dekho|dewa|ba|ar|ei)\b/i;

let left = 0;
for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    const t = line.trim();
    if (!t || t.startsWith("//") || t.startsWith("/*") || t.startsWith("*") || t.startsWith("{/*")) return;
    const code = line.split(/\s\/\/\s/)[0];
    if (hint.test(code)) {
      left++;
      console.log(`LEFTOVER ${file}:${i + 1}: ${t.slice(0, 150)}`);
    }
  });
}

console.log(
  left === 0
    ? "\nKono Banglish text baki nei.\n"
    : `\n${left} line-e ekhono Banglish thakte pare (upor LEFTOVER line-gulo). Amake pathao.\n`
);