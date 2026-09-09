/**
 * The `page` value an advertisement is registered under.
 *
 * Adverts only have a slot on these four pages — everywhere else there is
 * nothing on the front end reading them, so a row pointing anywhere else would
 * simply never show. The front end matches on the exact value, so this list is
 * the contract between the two and the admin picks from it.
 */
export enum AdvertisementPage {
  ConsultancyDetails = "ConsultancyDetails",
  Job = "Job",
  Magazine = "Magazine",
  /**
   * The blog details page. The key is misspelled on both sides; it is kept as
   * it is so existing rows keep matching. Renaming it means changing the front
   * end and the stored rows together.
   */
  BlogDetails = "MagazineDetils",
}
