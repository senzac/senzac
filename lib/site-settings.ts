export type SiteSettings = {
  contact: { phone: string; email: string; address: string; hours: string };
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
    youtube: string;
  };
  brand: { title: string; text: string };
  pages: {
    about: string;
    shipping: string;
    returns: string;
    privacy: string;
    terms: string;
  };
};

const ABOUT = `SENZAC is a premium streetwear T-shirt brand from Bangladesh. Our collections cover gaming, anime and street culture, with a focus on clean design, quality prints and a comfortable fit.

We sell directly to customers across Bangladesh. If you have a question about a product or an order, visit our Contact page and we will help you.`;

const SHIPPING = `We deliver all over Bangladesh. The delivery charge depends on your delivery area and is calculated automatically at checkout:

- Dhaka Metropolitan Area
- Other areas within Dhaka District
- Rest of Bangladesh

You can see the exact charge before you place your order.

After you place an order, we confirm it (for bKash and Nagad orders, after verifying your payment) and then prepare and ship it. You can follow your order at any time on the Track Order page using your Order ID and phone number.

Please make sure your name, phone number and address are correct. We may call you to confirm delivery details. If a delivery cannot be completed because of a wrong address or an unreachable phone number, we may contact you to arrange another delivery.`;

const RETURNS = `We want you to be happy with your T-shirt. If there is a problem with your order, please contact us as soon as you receive it.

You can request a return or exchange if:
- you received the wrong item or size
- the item is damaged or has a printing defect

Items must be unworn, unwashed and in their original condition. To start a return, contact us with your Order ID and photos of the item.

Refunds for approved returns are sent to the same method used for payment (bKash or Nagad) after we receive and check the item. Delivery charges are not refunded unless the return is due to our mistake.

Orders that fail payment verification are cancelled. If you already paid, we will contact you about a refund.`;

const PRIVACY = `This policy explains what information we collect and how we use it.

Information we collect: your name, phone number, email address (optional), delivery address, order details and, if you create an account, your account information. If you pay by bKash or Nagad, we only receive the Transaction ID you enter. We do not store your payment account passwords or PINs.

How we use it: to process and deliver your orders, to contact you about your orders, to send order confirmation and status emails, to let you track orders, and to improve our website.

Sharing: we share your delivery details only with delivery partners who need them to deliver your order. We do not sell your personal information.

Security: we use secure connections and restrict access to customer data. No online service can be 100 percent secure, but we work to protect your information.

Your choices: you can update your profile in your account, or contact us to correct or delete your information.

If we change this policy, the updated version will be published on this page.`;

const TERMS = `By using this website and placing an order, you agree to these terms.

Orders: when you place an order we receive your request. An order is confirmed after we review it and, for bKash and Nagad payments, verify your payment. We may cancel an order if an item is out of stock, a payment cannot be verified or information is incorrect.

Prices: prices are shown in Bangladeshi Taka (BDT). We may change prices and offers at any time, but the price at the time of your order applies to that order.

Payment: we accept bKash, Nagad and Cash on Delivery. For bKash and Nagad, you must send the correct amount and enter the correct Transaction ID.

Product information: we try to show colors and prints accurately, but they may look slightly different on your screen. Please check the size chart before ordering.

Delivery, returns and privacy: please read our Shipping Policy, Return and Refund Policy and Privacy Policy, which are part of these terms.

Accounts: you are responsible for keeping your account details safe.

Contact: if you have questions about these terms, please use our Contact page.`;

export const DEFAULT_SITE: SiteSettings = {
  contact: { phone: "", email: "", address: "", hours: "" },
  social: { instagram: "", facebook: "", tiktok: "", youtube: "" },
  brand: {
    title: "The SENZAC Story",
    text: "SENZAC is a streetwear T-shirt brand from Bangladesh. We keep things simple: clean design, premium feel, and T-shirts made to wear every day.",
  },
  pages: {
    about: ABOUT,
    shipping: SHIPPING,
    returns: RETURNS,
    privacy: PRIVACY,
    terms: TERMS,
  },
};

export const POLICY_TITLES: Record<string, string> = {
  shipping: "Shipping Policy",
  returns: "Return and Refund Policy",
  privacy: "Privacy Policy",
  terms: "Terms and Conditions",
};

function str(v: unknown, fallback = "") {
  return typeof v === "string" ? v : fallback;
}

export function parseSiteSettings(raw: unknown): SiteSettings {
  const r = raw as Record<string, Record<string, unknown> | undefined> | null;
  if (!r || typeof r !== "object") return DEFAULT_SITE;

  return {
    contact: {
      phone: str(r.contact?.phone),
      email: str(r.contact?.email),
      address: str(r.contact?.address),
      hours: str(r.contact?.hours),
    },
    social: {
      instagram: str(r.social?.instagram),
      facebook: str(r.social?.facebook),
      tiktok: str(r.social?.tiktok),
      youtube: str(r.social?.youtube),
    },
    brand: {
      title: str(r.brand?.title, DEFAULT_SITE.brand.title),
      text: str(r.brand?.text, DEFAULT_SITE.brand.text),
    },
    pages: {
      about: str(r.pages?.about) || DEFAULT_SITE.pages.about,
      shipping: str(r.pages?.shipping) || DEFAULT_SITE.pages.shipping,
      returns: str(r.pages?.returns) || DEFAULT_SITE.pages.returns,
      privacy: str(r.pages?.privacy) || DEFAULT_SITE.pages.privacy,
      terms: str(r.pages?.terms) || DEFAULT_SITE.pages.terms,
    },
  };
}