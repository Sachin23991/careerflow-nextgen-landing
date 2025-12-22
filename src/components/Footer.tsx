import { Github, Twitter, Linkedin, Mail } from "lucide-react";

const Footer = () => {
  const footerLinks = {
    Product: ["Features", "Pricing", "Demo", "Roadmap"],
    Resources: ["Blog", "Documentation", "Guides", "API"],
    Company: ["About", "Careers", "Contact", "Press Kit"],
    Legal: ["Privacy", "Terms", "Security", "Compliance"],
  };

  return (
    <footer className="bg-transparent border-t border-border">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 mb-8">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center space-x-2">
              {/* Logo image (matches Navbar) */}
              <img
                src="/logo.png"
                alt="CareerFlow logo"
                className="w-10 h-10 rounded-lg object-contain shadow-glow-primary footer__logo"
              />
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-violet-600 bg-clip-text text-transparent">
                CareerFlow
              </span>
            </div>
            <p className="text-foreground/80 max-w-xs font-semibold leading-relaxed">
              Empowering careers through AI-driven guidance, mentorship, and opportunity discovery.
            </p>
            <div className="flex space-x-3">
              {[Twitter, Linkedin, Github, Mail].map((Icon, i) => (
                <a key={i} href="#" className="w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center text-foreground/70 hover:text-primary hover:bg-primary/10 transition-colors">
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h3 className="font-bold text-foreground mb-4">{category}</h3>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-foreground/70 hover:text-primary transition-colors font-medium"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-foreground/60 font-medium">
          <p>&copy; 2025 CareerFlow. All rights reserved.</p>
          <p>Made By Sachin Rao </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
