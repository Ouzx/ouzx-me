import type { Locale } from "@orkide/i18n";
import { m } from "@orkide/i18n/messages";
import type { ReactNode } from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Tailwind,
  Text,
  pixelBasedPreset,
} from "react-email";

export interface LayoutProps {
  readonly locale: Locale;
  readonly preview: string;
  readonly siteUrl: string;
  readonly children: ReactNode;
}

/**
 * Shared shell for every ouzx.me email: a single centered column, pixel-based Tailwind (email
 * clients do not support `rem`), WCAG AA contrast and the locale on `<html lang>`.
 */
export const Layout = ({ locale, preview, siteUrl, children }: LayoutProps) => (
  <Html dir="ltr" lang={locale}>
    <Tailwind
      config={{
        presets: [pixelBasedPreset],
        theme: {
          extend: {
            // The skin's paper in the afternoon (packages/ui/src/tokens/tokens.json: case, panel,
            // ink, ink-2, signal-ink, and the line over white): email clients take no custom
            // properties, so the values are copied here.
            colors: {
              accent: "#a63c1a",
              canvas: "#f3f0e7",
              ink: "#1c2220",
              muted: "#4f5955",
              panel: "#e8e2d4",
              rule: "#dddede",
            },
          },
        },
      }}
    >
      <Head />
      <Body className="bg-canvas m-0 font-sans">
        <Preview>{preview}</Preview>
        <Container className="mx-auto my-8 max-w-[560px] overflow-hidden rounded-lg bg-white">
          {/* Hosted by the web Worker (`pnpm media`): email clients only load absolute URLs. */}
          <Img
            src={`${siteUrl}/media/email-header.jpg`}
            width="560"
            height="140"
            alt={m.site_name({}, { locale })}
            className="block h-auto w-full"
          />
          <Section className="px-8 py-6">
            <Section>{children}</Section>
            <Hr className="border-rule my-6 border-solid" />
            <Text className="m-0 text-xs text-muted">
              {m.email_footer(
                { siteName: m.site_name({}, { locale }), siteUrl },
                { locale }
              )}
            </Text>
          </Section>
        </Container>
      </Body>
    </Tailwind>
  </Html>
);
