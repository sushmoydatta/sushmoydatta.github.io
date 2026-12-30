import { SettingsProvider } from "./settings";
import { Hero } from "./components/Hero";
import { Work } from "./components/Work";
import { About, Contact, Credentials, Experience, Nav, Skills } from "./components/Sections";

export default function App() {
  return (
    <SettingsProvider>
      <Nav />
      <Hero />
      <main>
        <Work />
        <About />
        <Experience />
        <Skills />
        <Credentials />
      </main>
      <Contact />
    </SettingsProvider>
  );
}
