export interface Trainer {
  name: string;
  /** one-line personality shown on the booking card */
  note: string;
}

export const TRAINERS: Trainer[] = [
  { name: "Trainer Mira", note: "Cheerful and always in a hurry." },
  { name: "Trainer Odo", note: "Quiet, fond of long walks." },
  { name: "Trainer Juniper", note: "Collects pressed flowers." },
  { name: "Trainer Bastien", note: "Loud laugh, soft heart." },
  { name: "Trainer Wren", note: "Travels light, writes postcards." },
  { name: "Trainer Sol", note: "Never without a snack." },
  { name: "Trainer Pim", note: "Very, very particular." },
  { name: "Trainer Okoye", note: "Calm in every storm." },
];

export const GUEST_NAMES = ["Biscuit", "Nib", "Pebble", "Sprout", "Cinder", "Bubbles", "Moss", "Tango", "Pip", "Waffle", "Ziggy", "Dot", "Clover", "Ash", "Marlin", "Fig"];
