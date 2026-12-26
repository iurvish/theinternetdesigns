import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allElements, elementTypes } from "@/features/apps/catalog";
import { ElementsView } from "@/features/apps/views";

type Props = PageProps<"/apps/elements/[type]">;

export const dynamicParams = false;
export const generateStaticParams = () =>
  elementTypes().map(({ slug }) => ({ type: slug }));

const typeOf = (slug: string) => elementTypes().find((t) => t.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const type = typeOf((await params).type);
  return { title: type ? `${type.name} in apps` : "App UI elements" };
}

export default async function ElementTypePage({ params }: Props) {
  const type = typeOf((await params).type);
  if (!type) notFound();
  return (
    <ElementsView
      key={type.slug}
      elements={allElements().filter((e) => e.type === type.name)}
      showApp
    />
  );
}
