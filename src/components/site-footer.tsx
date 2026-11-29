import type { Dictionary } from "@/i18n/dictionaries";

type SiteFooterProps = {
  footer: Dictionary["footer"];
};

export function SiteFooter({ footer }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong className="footer-brand">IQRAA <span aria-hidden="true">اقرأ</span></strong>
          <p>{footer.note}</p>
        </div>
        <small>© {new Date().getFullYear()} IQRAA. {footer.rights}</small>
      </div>
    </footer>
  );
}
