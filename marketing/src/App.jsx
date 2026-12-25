// RATELY.COM: one page. The sections, from top to bottom.
import "./styles/palette.css";
import "./styles/base.css";
import Header from "./sections/header/Header.jsx";
import Hero from "./sections/hero/Hero.jsx";
import { useGuestDemo } from "./sections/hero/useGuestDemo.js";
import Logos from "./sections/logos/Logos.jsx";
import Results from "./sections/results/Results.jsx";
import Features from "./sections/features/Features.jsx";

export default function App() {
  const demo = useGuestDemo(); // the header's buttons play it too
  return (
    <>
      <Header demo={demo} />
      <main>
        <Hero demo={demo} />
        <Logos />
        <Results />
        <Features />
      </main>
    </>
  );
}
