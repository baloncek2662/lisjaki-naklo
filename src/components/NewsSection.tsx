import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import NewsGrid from "@/components/NewsGrid";
import { newsData } from "@/data/news";

const NewsSection = () => {
  const displayedNews = newsData.slice(0, 4);

  return (
    <section id="news" className="py-12 md:py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            Novice
          </h2>
          <Link
            to="/novice"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
          >
            Vse novice
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <NewsGrid articles={displayedNews} headingLevel="h3" />
      </div>
    </section>
  );
};

export default NewsSection;
