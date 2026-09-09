/**
 * The `page` value a banner is registered under.
 *
 * The front end looks its banner up by an exact string match, so this list is
 * the contract between the two: every key a page asks for must exist here, and
 * the admin picks from this same list rather than typing it.
 */
export enum BannerPage {
  About = "About",
  Accreditation = "Accreditation",
  Blogs = "Blogs",
  Consultancy = "Consultancy",
  ConsultancyDetails = "ConsultancyDetails",
  Contact = "Contact",
  Education = "Education",
  EducationDetails = "EducationDetails",
  ElFacts = "ElFacts",
  Exercises = "Exercises",
  Gallary = "Gallary",
  Graduates = "Graduates",
  Home = "Home",
  Job = "Job",
  JoinPage = "JoinPage",
  Library = "Library",
  Magazine = "Magazine",
  Management = "Management",
  Team = "Team",
  Testimonials = "Testimonials",
}
