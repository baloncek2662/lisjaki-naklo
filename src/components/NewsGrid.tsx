import { ArrowRight, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import type { NewsArticle } from "@/data/news";

const NewsGrid = ({ articles, headingLevel = "h2" }: {
  articles: NewsArticle[];
  headingLevel?: "h2" | "h3";
}) => {
  const Heading = headingLevel;

  return (
    <ul className="grid border-t border-border/50 sm:grid-cols-2 sm:gap-x-6 xl:grid-cols-4">
      {articles.map((article) => (
        <li key={article.id} className="min-w-0 border-b border-border/50 py-6">
          <article className="h-full">
            <Link
              to={`/novice/${article.slug}`}
              className="group flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
            >
              <img
                src={article.image}
                alt={article.title}
                loading="lazy"
                className={`h-44 w-full bg-secondary ${article.imageFit === "contain" ? "object-contain" : "object-cover"}`}
              />
              <div className="mb-2 mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar size={13} aria-hidden="true" />
                <span>{article.date}</span>
              </div>
              <Heading className="mb-3 text-lg font-bold leading-6 text-foreground transition-colors group-hover:text-primary sm:min-h-12">
                {article.title}
              </Heading>
              <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
                {article.excerpt}
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                Preberi več
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          </article>
        </li>
      ))}
    </ul>
  );
};

export default NewsGrid;
