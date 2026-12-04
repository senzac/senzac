export type Mapped = {
  orderStatus: "shipped" | "out_for_delivery" | "delivered" | "returned" | null;
  note: string;
  final: boolean;
};

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

// Courier-er status-ke amader order status-e milai
export function mapStatus(provider: string, raw: string): Mapped {
  const k = key(raw);

  if (provider === "steadfast") {
    switch (k) {
      case "delivered":
      case "deliveredapprovalpending":
        return { orderStatus: "delivered", note: "Delivered by Steadfast.", final: true };
      case "partialdelivered":
      case "partialdeliveredapprovalpending":
        return {
          orderStatus: null,
          note: "Partially delivered. Our team will contact you.",
          final: false,
        };
      case "cancelled":
      case "cancelledapprovalpending":
        return {
          orderStatus: null,
          note: "The courier cancelled this parcel. Our team is checking.",
          final: true,
        };
      case "hold":
        return {
          orderStatus: null,
          note: "The parcel is on hold at Steadfast.",
          final: false,
        };
      case "pending":
      case "inreview":
        return {
          orderStatus: null,
          note: "Parcel booked with Steadfast, waiting for pickup.",
          final: false,
        };
      default:
        return { orderStatus: null, note: "", final: false };
    }
  }

  // Pathao
  if (k.includes("partial")) {
    return {
      orderStatus: null,
      note: "Partially delivered. Our team will contact you.",
      final: false,
    };
  }
  if (k.includes("failed")) {
    return {
      orderStatus: null,
      note: "A delivery attempt failed. Our team will contact you.",
      final: false,
    };
  }
  if (k.includes("cancel")) {
    return {
      orderStatus: null,
      note: "The courier cancelled this parcel. Our team is checking.",
      final: true,
    };
  }
  if (k.includes("return")) {
    return {
      orderStatus: "returned",
      note: "The parcel is being returned to us.",
      final: true,
    };
  }
  if (k === "delivered") {
    return { orderStatus: "delivered", note: "Delivered by Pathao.", final: true };
  }
  if (k.includes("hold")) {
    return {
      orderStatus: null,
      note: "The parcel is on hold at Pathao.",
      final: false,
    };
  }
  if (k.includes("assignedfordelivery")) {
    return {
      orderStatus: "out_for_delivery",
      note: "Out for delivery with Pathao.",
      final: false,
    };
  }
  if (k.includes("pickedup") || k === "picked") {
    return { orderStatus: "shipped", note: "Picked up by Pathao.", final: false };
  }
  if (k.includes("transit") || k.includes("hub")) {
    return {
      orderStatus: "shipped",
      note: "Your parcel is on the way (Pathao).",
      final: false,
    };
  }
  return {
    orderStatus: null,
    note: "Parcel booked with Pathao, waiting for pickup.",
    final: false,
  };
}

// "in_review" ba "AtTheSortingHub" ke sundor lekha-y
export function statusLabel(raw: string | null) {
  if (!raw) return "Booked";
  const s = raw
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}