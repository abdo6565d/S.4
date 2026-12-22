"use client";
import { NewsSection } from "@/components/home/ContentSections";
export default function NewsPage() {
  return <main><NewsSection limit={60} /></main>;
}
