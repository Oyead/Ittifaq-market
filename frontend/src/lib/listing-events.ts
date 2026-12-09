export const LISTING_SAVED_EVENT = "ittifaq:listing-saved";

export type ListingSavedDetail = {
  listingId: number;
  saved: number;
  isSaved: boolean;
};
