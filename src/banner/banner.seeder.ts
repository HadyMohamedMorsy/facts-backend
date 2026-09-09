import { DataSource } from "typeorm";
import { BannerPage } from "src/shared/enum/banner-page.enum";
import { Banner } from "./banner.entity";

const getRandomImage = (w = 600, h = 400, seed?: number) =>
  `https://picsum.photos/seed/${seed ?? Math.floor(Math.random() * 1000) + 1}/${w}/${h}`;

export async function seedBanners(dataSource: DataSource): Promise<void> {
  const repo = dataSource.getRepository(Banner);
  const pages: BannerPage[] = [
    BannerPage.Home,
    BannerPage.About,
    BannerPage.Blogs,
    BannerPage.Consultancy,
    BannerPage.ConsultancyDetails,
    BannerPage.Contact,
    BannerPage.Education,
    BannerPage.EducationDetails,
    BannerPage.ElFacts,
    BannerPage.Gallary,
    BannerPage.Job,
    BannerPage.JoinPage,
    BannerPage.Magazine,
    BannerPage.Team,
  ];
  const existing = await repo.find({ where: pages.map(p => ({ page: p })) });
  const existingPages = new Set(existing.map(b => b.page));
  const toCreate = pages.filter(p => !existingPages.has(p));
  if (toCreate.length === 0) {
    console.log("ℹ️  Banners already seeded.");
    return;
  }

  const data: Array<{ page: BannerPage; content: any[]; featuredImage: string }> = [
    {
      page: BannerPage.Home,
      featuredImage: getRandomImage(1920, 600, 1),
      content: [
        {
          title: "Welcome Home",
          short_description: "Discover our services",
          description:
            "FACTS brings training, consultancy, and professional development together in one place.",
          language_id: 1,
        },
        {
          title: "مرحباً بك",
          short_description: "اكتشف خدماتنا",
          description: "تجمع FACTS بين التدريب والاستشارات والتطوير المهني في مكان واحد.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.About,
      featuredImage: getRandomImage(1920, 600, 2),
      content: [
        {
          title: "About Us",
          short_description: "Who we are",
          description:
            "Learn how FACTS was built, what we stand for, and the standards behind every program we deliver.",
          language_id: 1,
        },
        {
          title: "من نحن",
          short_description: "تعرف علينا",
          description:
            "تعرّف على نشأة FACTS، وما نؤمن به، والمعايير التي يقوم عليها كل برنامج نقدّمه.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Blogs,
      featuredImage: getRandomImage(1920, 600, 3),
      content: [
        {
          title: "Blogs",
          short_description: "Read our latest articles",
          description:
            "Insights, guides, and updates from our trainers and consultants across every field we work in.",
          language_id: 1,
        },
        {
          title: "المدونات",
          short_description: "اقرأ أحدث مقالاتنا",
          description: "رؤى وأدلة وتحديثات من مدربينا ومستشارينا في كل المجالات التي نعمل بها.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Consultancy,
      featuredImage: getRandomImage(1920, 600, 4),
      content: [
        {
          title: "Consultancy",
          short_description: "Expert advisory services",
          description:
            "Practical advisory work that turns your goals into a plan your team can actually execute.",
          language_id: 1,
        },
        {
          title: "الاستشارات",
          short_description: "خدمات استشارية متخصصة",
          description: "عمل استشاري عملي يحوّل أهدافك إلى خطة يستطيع فريقك تنفيذها فعلاً.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.ConsultancyDetails,
      featuredImage: getRandomImage(1920, 600, 5),
      content: [
        {
          title: "Consultancy Details",
          short_description: "Service details and benefits",
          description:
            "Everything this service covers — scope, deliverables, and what you walk away with.",
          language_id: 1,
        },
        {
          title: "تفاصيل الاستشارة",
          short_description: "تفاصيل الخدمة وفوائدها",
          description: "كل ما تشمله هذه الخدمة — نطاق العمل والمخرجات وما ستحصل عليه في النهاية.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Contact,
      featuredImage: getRandomImage(1920, 600, 6),
      content: [
        {
          title: "Contact",
          short_description: "Get in touch",
          description:
            "Tell us what you need and the right person on our team will get back to you.",
          language_id: 1,
        },
        {
          title: "اتصل بنا",
          short_description: "تواصل معنا",
          description: "أخبرنا بما تحتاجه وسيتواصل معك الشخص المناسب من فريقنا.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Education,
      featuredImage: getRandomImage(1920, 600, 7),
      content: [
        {
          title: "Educations",
          short_description: "Discover our courses",
          description:
            "Programs built around real practice, so what you learn is ready to use at work.",
          language_id: 1,
        },
        {
          title: "البرامج التعليمية",
          short_description: "اكتشف دوراتنا",
          description: "برامج مبنية على التطبيق العملي، فما تتعلمه جاهز للاستخدام في عملك.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.EducationDetails,
      featuredImage: getRandomImage(1920, 600, 8),
      content: [
        {
          title: "Course Details",
          short_description: "Full course information",
          description:
            "Outline, schedule, and outcomes — everything you need before you enroll.",
          language_id: 1,
        },
        {
          title: "تفاصيل الدورة",
          short_description: "معلومات كاملة عن الدورة",
          description: "المحتوى والجدول والمخرجات — كل ما تحتاج معرفته قبل التسجيل.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.ElFacts,
      featuredImage: getRandomImage(1920, 600, 14),
      content: [
        {
          title: "EL-FACTS",
          short_description: "Coming soon",
          description:
            "We are putting EL-FACTS together right now — check back shortly.",
          language_id: 1,
        },
        {
          title: "EL-FACTS",
          short_description: "قريباً",
          description: "نجهّز EL-FACTS حاليًا — تابعنا قريبًا.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Gallary,
      featuredImage: getRandomImage(1920, 600, 9),
      content: [
        {
          title: "Gallary",
          short_description: "Moments from our academy",
          description:
            "A look inside our sessions, workshops, and the people who make them happen.",
          language_id: 1,
        },
        {
          title: "المعرض",
          short_description: "لحظات من الأكاديمية",
          description: "نظرة من الداخل على جلساتنا وورش العمل والأشخاص الذين يقفون خلفها.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Job,
      featuredImage: getRandomImage(1920, 600, 10),
      content: [
        {
          title: "Jobs",
          short_description: "Find your next opportunity",
          description:
            "Open roles across our academy and partner organizations, updated as they come in.",
          language_id: 1,
        },
        {
          title: "الوظائف",
          short_description: "ابحث عن فرصتك القادمة",
          description: "وظائف شاغرة في الأكاديمية والجهات الشريكة، يتم تحديثها أولاً بأول.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.JoinPage,
      featuredImage: getRandomImage(1920, 600, 11),
      content: [
        {
          title: "Join Us",
          short_description: "Be part of FACTS Academy",
          description:
            "How to apply, what we look for, and what to expect once your application is in.",
          language_id: 1,
        },
        {
          title: "انضم إلينا",
          short_description: "كن جزءاً من أكاديمية FACTS",
          description: "كيفية التقديم، وما الذي نبحث عنه، وما يحدث بعد إرسال طلبك.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Magazine,
      featuredImage: getRandomImage(1920, 600, 12),
      content: [
        {
          title: "Magazine",
          short_description: "Insights & stories",
          description:
            "Longer reads on the industries we work in, and the stories behind our work.",
          language_id: 1,
        },
        {
          title: "مجلة",
          short_description: "رؤى وقصص",
          description: "مقالات موسّعة عن القطاعات التي نعمل بها، والقصص التي تقف خلف عملنا.",
          language_id: 2,
        },
      ],
    },
    {
      page: BannerPage.Team,
      featuredImage: getRandomImage(1920, 600, 13),
      content: [
        {
          title: "Team",
          short_description: "Meet our experts",
          description:
            "The trainers, consultants, and staff you will be working with at FACTS.",
          language_id: 1,
        },
        {
          title: "الفريق",
          short_description: "تعرّف على خبرائنا",
          description: "المدربون والمستشارون وفريق العمل الذين ستتعامل معهم في FACTS.",
          language_id: 2,
        },
      ],
    },
  ].filter(d => toCreate.includes(d.page));

  const entities = repo.create(data);
  await repo.save(entities);
  console.log(`✅ Seeded ${entities.length} banners.`);
}

if (require.main === module) {
  import("../../typeorm-cli").then(async ({ connectionSource }) => {
    try {
      await connectionSource.initialize();
      console.log("📦 Starting banner seeder...");
      await seedBanners(connectionSource);
      await connectionSource.destroy();
      console.log("✅ Banner seeder completed!");
      process.exit(0);
    } catch (error) {
      console.error("❌ Error seeding banners:", error);
      process.exit(1);
    }
  });
}
