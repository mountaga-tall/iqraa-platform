import Image from "next/image";
import type { Dictionary } from "@/i18n/dictionaries";

type SiteFooterProps = { footer: Dictionary["footer"] };

export function SiteFooter({ footer }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-identity">
          <Image src="/brand/iqraa-mark.svg" width={38} height={38} alt="" />
          <div>
            <strong className="footer-brand">
              IQRAA <span lang="ar" aria-hidden="true">اقرأ</span>
            </strong>
            <p>{footer.note}</p>
          </div>
        </div>
        <small>© {new Date().getFullYear()} IQRAA. {footer.rights}</small>
      </div>
    </footer>
  );
}
