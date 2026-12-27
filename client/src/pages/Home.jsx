import Navbar from "../components/Navbar";
import Hero from "../sections/Hero";
import Features from "../components/Features";
import HowItWorks from "../components/HowItWorks";
import SOSShowcase from "../components/SOSShowcase";
import Stats from "../components/Stats";
import Footer from "../components/Footer";

function Home() {
  return (
    <div className="min-h-screen">
      <Navbar />

      <main>
        {/* Hero Section */}
        <Hero />

        {/* Features Section */}
        <section id="features" className="scroll-mt-24">
          <Features />
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="scroll-mt-24">
          <HowItWorks />
        </section>

        {/* SOS Showcase */}
        <SOSShowcase />

        {/* Platform Statistics */}
        <Stats />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default Home;