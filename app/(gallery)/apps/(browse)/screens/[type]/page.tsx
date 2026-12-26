import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allScreens, screenTypes } from "@/features/apps/catalog";
import { ScreensView } from "@/features/apps/views";

type Props = PageProps<"/apps/screens/[type]">;

export const dynamicParams = false;
export const generateStaticParams = () =>
  screenTypes().map(({ slug }) => ({ type: slug }));

const typeOf = (slug: string) => screenTypes().find((t) => t.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const type = typeOf((await params).type);
  return { title: type ? `${type.name} screens in apps` : "App screens" };
}

export default async function ScreenTypePage({ params }: Props) {
  const type = typeOf((await params).type);
  if (!type) notFound();
  return (
    <ScreensView
      key={type.slug}
      screens={allScreens().filter((s) => s.pattern === type.name)}
    />
  );
}
