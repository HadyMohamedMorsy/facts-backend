import { User } from "src/users/user.entity";
import { DataSource } from "typeorm";
import { Statistics } from "./statistics.entity";

export async function seedStatistics(dataSource: DataSource): Promise<void> {
  const repo = dataSource.getRepository(Statistics);
  const userRepo = dataSource.getRepository(User);
  const users = await userRepo.find({ take: 1 });
  if (users.length === 0) {
    console.log("⚠️  No users. Run user seeder first.");
    return;
  }

  const count = await repo.count();
  if (count >= 4) {
    console.log("ℹ️  Statistics already seeded.");
    return;
  }

  const data = [
    {
      orderIndex: 1,
      value: 150,
      content: [
        {
          title: "Happy Clients",
          description: "Organizations that came back to us for a second programme.",
          language_id: 1,
        },
        {
          title: "عميل سعيد",
          description: "جهات رجعت لنا مرة تانية لبرنامج جديد.",
          language_id: 2,
        },
      ],
    },
    {
      orderIndex: 2,
      value: 50,
      content: [
        {
          title: "Projects Done",
          description: "Training and consultancy projects delivered end to end.",
          language_id: 1,
        },
        {
          title: "مشروع منجز",
          description: "مشاريع تدريب واستشارات اتنفذت من الأول للآخر.",
          language_id: 2,
        },
      ],
    },
    {
      orderIndex: 3,
      value: 10,
      content: [
        {
          title: "Years Experience",
          description: "A decade of building programmes around real practice.",
          language_id: 1,
        },
        {
          title: "سنوات خبرة",
          description: "عشر سنين في بناء برامج قايمة على التطبيق العملي.",
          language_id: 2,
        },
      ],
    },
    {
      orderIndex: 4,
      value: 25,
      content: [
        {
          title: "Awards Won",
          description: "Recognition from bodies that audit how we teach.",
          language_id: 1,
        },
        {
          title: "جائزة",
          description: "تقدير من جهات بتراجع طريقتنا في التدريب.",
          language_id: 2,
        },
      ],
    },
  ].slice(0, 4 - count);

  const entities = repo.create(data.map(d => ({ ...d, createdBy: users[0] })));
  await repo.save(entities);
  console.log(`✅ Seeded ${entities.length} statistics.`);
}

if (require.main === module) {
  import("../../typeorm-cli").then(async ({ connectionSource }) => {
    try {
      await connectionSource.initialize();
      console.log("📦 Starting statistics seeder...");
      await seedStatistics(connectionSource);
      await connectionSource.destroy();
      console.log("✅ Statistics seeder completed!");
      process.exit(0);
    } catch (error) {
      console.error("❌ Error seeding statistics:", error);
      process.exit(1);
    }
  });
}
