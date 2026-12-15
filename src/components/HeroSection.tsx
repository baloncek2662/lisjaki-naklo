import { Button } from "@/components/ui/button";
import { Trophy, Instagram } from "lucide-react";
import heroPitch from "@/assets/hero-2.jpg";

const HeroSection = () => {
  return (
    <section id="home" className="home-hero">
      <div className="home-hero-pitch" aria-hidden="true" />
      <div className="container mx-auto px-4 home-hero-layout">
        <div className="home-hero-copy">
          <h1 className="home-hero-heading">
            <span className="home-hero-name">Lisjaki Naklo</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground mb-8">
            Tu najdete najnovejše novice, rezultate in fotografije s terena
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button variant="default" size="xl" className="gap-2" asChild>
              <a href="/tekme">
                <Trophy size={20} />
                Zadnji Rezultati
              </a>
            </Button>
            <Button variant="outline" size="xl" className="gap-2 border-foreground/30 bg-transparent hover:bg-background/50" asChild>
              <a href="https://www.instagram.com/lisjakinaklo/" target="_blank" rel="noopener noreferrer">
                <Instagram size={20} />
                Spremljaj nas
              </a>
            </Button>
          </div>
        </div>
        <div className="home-hero-photo">
          <img
            src={heroPitch}
            alt="Lisjaki Naklo team photo"
            className="block w-full h-auto"
            width={2048}
            height={1365}
          />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
