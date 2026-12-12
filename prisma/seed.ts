import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("demo1234", 10);

  // Demo User 1: Sofía Méndez (2 public portfolios: Dark & Light)
  const sofia = await prisma.user.upsert({
    where: { username: "sofiamendez" },
    update: {},
    create: {
      username: "sofiamendez",
      email: "sofia@fotfolio.demo",
      passwordHash,
      displayName: "Sofía Méndez",
      bio: "Fotógrafa documental y de paisajes australes. Explorando la luz natural, el silencio y la escala humana en el sur del continente.",
      avatarUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      location: "Bariloche & Buenos Aires, Argentina",
      contactEmail: "hola@sofiamendez.foto",
      phone: "+54 9 11 5555-0192",
      instagram: "sofiamendez.foto",
      website: "https://sofiamendez.foto",
    },
  });

  const existingPatagonia = await prisma.portfolio.findUnique({
    where: { userId_slug: { userId: sofia.id, slug: "luces-de-patagonia" } },
  });

  if (!existingPatagonia) {
    await prisma.portfolio.create({
      data: {
        userId: sofia.id,
        title: "Luces de Patagonia",
        slug: "luces-de-patagonia",
        description:
          "Serie capturada durante el otoño austral entre montañas graníticas, bosques de lengas y lagos glaciares.",
        isPublic: true,
        theme: "dark",
        gap: 16,
        rowHeight: 90,
        compactVertical: true,
        photos: {
          create: [
            {
              imageUrl:
                "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=85",
              title: "Valle en calma al amanecer",
              caption: "24mm · f/8 · 1/125s · ISO 100",
              x: 0,
              y: 0,
              w: 8,
              h: 6,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=85",
              title: "Cumbres bajo las estrellas",
              caption: "Exposición nocturna de 20 segundos en altura.",
              x: 8,
              y: 0,
              w: 4,
              h: 6,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85",
              title: "Niebla entre agujas",
              caption: "Primeros rayos tras la tormenta.",
              x: 0,
              y: 6,
              w: 4,
              h: 4,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=85",
              title: "Bosque profundo",
              caption: "50mm · f/4 · Luz difusa matinal",
              x: 4,
              y: 6,
              w: 8,
              h: 4,
            },
          ],
        },
      },
    });
  }

  const existingRetratos = await prisma.portfolio.findUnique({
    where: { userId_slug: { userId: sofia.id, slug: "retratos-luz-natural" } },
  });

  if (!existingRetratos) {
    await prisma.portfolio.create({
      data: {
        userId: sofia.id,
        title: "Retratos en Luz Natural",
        slug: "retratos-luz-natural",
        description:
          "Sesiones editoriales íntimas realizadas únicamente con luz de ventana y película de formato medio.",
        isPublic: true,
        theme: "light",
        gap: 20,
        rowHeight: 90,
        compactVertical: true,
        photos: {
          create: [
            {
              imageUrl:
                "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=1200&q=85",
              title: "Estudio de tarde I",
              caption: "85mm · f/2.0 · Luz lateral",
              x: 0,
              y: 0,
              w: 5,
              h: 6,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1200&q=85",
              title: "Mirada abierta",
              caption: "Exteriores en día nublado",
              x: 5,
              y: 0,
              w: 7,
              h: 6,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=85",
              title: "Contraluz dorado",
              caption: "Última hora en terraza",
              x: 0,
              y: 6,
              w: 12,
              h: 5,
            },
          ],
        },
      },
    });
  }

  // Demo User 2: Mateo Rivas (Architectural Photography)
  const mateo = await prisma.user.upsert({
    where: { username: "mateorivas" },
    update: {},
    create: {
      username: "mateorivas",
      email: "mateo@fotfolio.demo",
      passwordHash,
      displayName: "Mateo Rivas",
      bio: "Fotógrafo de arquitectura contemporánea, interiorismo y geometría urbana para estudios y publicaciones internacionales.",
      avatarUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      location: "Montevideo / Córdoba",
      contactEmail: "estudio@mateorivas.arq",
      instagram: "mateorivas.arq",
    },
  });

  const existingArq = await prisma.portfolio.findUnique({
    where: {
      userId_slug: { userId: mateo.id, slug: "geometria-y-hormigon" },
    },
  });

  if (!existingArq) {
    await prisma.portfolio.create({
      data: {
        userId: mateo.id,
        title: "Geometría y Hormigón",
        slug: "geometria-y-hormigon",
        description:
          "Líneas puras, sombras duras de mediodía y volúmenes brutalistas en el espacio urbano.",
        isPublic: true,
        theme: "dark",
        gap: 12,
        rowHeight: 90,
        compactVertical: true,
        photos: {
          create: [
            {
              imageUrl:
                "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=85",
              title: "Perspectiva vertical",
              caption: "Lente descentrable 17mm",
              x: 0,
              y: 0,
              w: 4,
              h: 6,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1600&q=85",
              title: "Curvas en blanco",
              caption: "Pabellón cultural al mediodía",
              x: 4,
              y: 0,
              w: 8,
              h: 6,
            },
            {
              imageUrl:
                "https://images.unsplash.com/photo-1479839672679-a46483c0e7c8?auto=format&fit=crop&w=1400&q=85",
              title: "Ritmo de fachada",
              caption: "Detalle constructivo y reflejos",
              x: 0,
              y: 6,
              w: 12,
              h: 5,
            },
          ],
        },
      },
    });
  }

  console.log("Demo seed completado con éxito.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
