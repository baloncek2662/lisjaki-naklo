import { Calendar, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import NewsGrid from "@/components/NewsGrid";
import { newsData } from "@/data/news";

const Novice = () => {
  const [featured, ...articles] = newsData;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-14 md:pt-16">
        <section aria-label="Novice">
          {featured && (
            <article className="editorial-banner py-8 md:py-12">
              <div className="container mx-auto px-4">
                <Link
                  to={`/novice/${featured.slug}`}
                  className="group grid items-center gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10"
                >
                  <img
                    src={featured.image}
                    alt={featured.title}
                    fetchPriority="high"
                    className={`h-80 w-full bg-secondary md:h-96 ${featured.imageFit === "contain" ? "object-contain" : "object-cover"}`}
                  />
                  <div className="max-w-xl">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                      Najnovejša novica
                    </p>
                    <div className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar size={13} aria-hidden="true" />
                      <span>{featured.date}</span>
                    </div>
                    <h1 className="mb-4 text-3xl font-extrabold text-foreground transition-colors group-hover:text-primary lg:text-4xl">
                      {featured.title}
                    </h1>
                    <p className="mb-5 text-base leading-relaxed text-muted-foreground md:text-lg">
                      {featured.excerpt}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      Preberi več
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </div>
            </article>
          )}
          <div className="container mx-auto px-4 py-6 md:py-8">
            <NewsGrid articles={articles} />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Novice;
