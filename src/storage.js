// Persistence for the deck. Same async shape the app already expected, so the
// component does not care whether it is running on localStorage or something else.
// Swapping this file for a fetch against an API is the only change needed to move
// decks off the device.

export const storage = {
  async get(key) {
    const value = localStorage.getItem(key);
    if (value === null) throw new Error("No value stored for " + key);
    return { key, value };
  },
  async set(key, value) {
    localStorage.setItem(key, value);
    return { key, value };
  },
  async remove(key) {
    localStorage.removeItem(key);
    return { key, deleted: true };
  },
};
