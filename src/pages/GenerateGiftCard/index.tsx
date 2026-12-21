import {
  type ChangeEvent,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "react-toastify";
import copy from "clipboard-copy";
import { QRCodeCanvas } from "qrcode.react";
import styled from "styled-components";

import { BackIcon } from "@p2p-gifts/assets/icons";
import Button from "@p2p-gifts/components/Button";
import ColorPicker from "@p2p-gifts/components/ColorPicker";
import { Container } from "@p2p-gifts/components/Containers";
import GiftCardPreview, {
  GiftCard,
} from "@p2p-gifts/components/GiftCardPreview";
import GiftNoteEditor from "@p2p-gifts/components/GiftNoteEditor";
import { Label } from "@p2p-gifts/components/Label";
import Select from "@p2p-gifts/components/Select";
import {
  H3,
  WizardStepSummary,
  WizardStepTitle,
} from "@p2p-gifts/components/Texts";
import { StoreContext, WIZARD_STEP } from "@p2p-gifts/contexts/Store";
import {
  CARD_STYLE_GROUPS,
  DEFAULT_CARD_TEMPLATE_ID,
  getCardTemplateBackgroundUrl,
  getCardTemplateById,
  getCardTemplateQrColor,
  getCardTemplateTextColor,
  hasTemplateAttribution,
} from "@p2p-gifts/data/cardTemplates";
import {
  downloadGiftCardImage,
  downloadQrCodeImage,
  getGiftQrImageSettings,
  GIFT_QR_EXPORT_SIZE,
  preloadGiftQrLogo,
  waitForQrCanvasPaint,
} from "@p2p-gifts/lib/giftCardExport";
import { CLAIM_APP_ORIGIN } from "@p2p-gifts/lib/site";
import { loadGiftCardFonts } from "@p2p-gifts/lib/webFonts";
import { sizes as breakpoints } from "@p2p-gifts/styles/media";

const QR_DOMAIN = CLAIM_APP_ORIGIN.replace(/^https?:\/\//, "");

const DESKTOP_MIN = breakpoints.lg + 1;

const PageLayout = styled.div`
  width: 100%;
  max-width: ${({ theme }) => theme.sizes.cardMaxWidth};
  margin-inline: auto;

  @media (min-width: ${DESKTOP_MIN}px) {
    max-width: ${({ theme }) => theme.sizes.giftCardMaxWidth};
  }
`;

const PageTop = styled.header`
  width: 100%;
  margin-bottom: ${({ theme }) => theme.sizes.x2l};
`;

const BackNavButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: none;
  border-radius: ${({ theme }) => theme.radius.form};
  background: ${({ theme }) => theme.colors.card};
  box-shadow: ${({ theme }) =>
    theme.mode === "dark"
      ? `0 2px 8px rgba(0, 0, 0, 0.4), ${theme.colors.cardShadow}`
      : `0 4px 14px rgba(15, 23, 42, 0.12), ${theme.colors.cardShadow}`};
  cursor: pointer;
  transition:
    box-shadow 0.2s ease,
    transform 0.2s ease;

  &:hover {
    box-shadow: ${({ theme }) =>
      theme.mode === "dark"
        ? `0 4px 12px rgba(0, 0, 0, 0.5), ${theme.colors.cardShadow}`
        : `0 8px 24px rgba(15, 23, 42, 0.16), ${theme.colors.cardShadow}`};
    transform: scale(1.05);
  }

  img {
    display: block;
    width: 1.125rem;
    height: 1.125rem;
  }
`;

const GiftCardContainer = styled(Container)`
  @media (min-width: ${DESKTOP_MIN}px) {
    max-width: none;
  }
`;

const ContentGrid = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.sizes.x2l};

  @media (min-width: ${DESKTOP_MIN}px) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: start;
    gap: ${({ theme }) => theme.sizes.x4l};
  }
`;

const PreviewColumn = styled.section`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.sizes.lg};
  min-width: 0;

  @media (min-width: ${DESKTOP_MIN}px) {
    align-items: stretch;
  }
`;

const PreviewHeading = styled(H3)`
  margin-bottom: 0;
  font-size: ${({ theme }) => theme.fontSize.xl};
  text-align: center;
`;

const TemplateAttribution = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: center;
  line-height: 1.4;

  a {
    color: ${({ theme }) => theme.colors.primary};
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
`;

const QrDomainNote = styled.ul`
  align-self: center;
  margin: ${({ theme }) => theme.sizes.x3s} 0 0;
  padding-left: ${({ theme }) => theme.sizes.lg};
  font-size: ${({ theme }) => theme.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: left;
  line-height: 1.4;

  & > li {
    list-style: disc outside;
  }
`;

const QrDomainHighlight = styled.span`
  font-weight: ${({ theme }) => theme.weights.bold};
  color: ${({ theme }) => theme.colors.textStrong};
`;

const SettingsColumn = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.sizes.x2l};
`;

const SettingsHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.sizes.x3s};
  text-align: center;
  width: 100%;

  @media (min-width: ${DESKTOP_MIN}px) {
    align-items: flex-start;
    text-align: left;
  }
`;

const SettingsStepTitle = styled(WizardStepTitle)`
  justify-content: center;

  @media (min-width: ${DESKTOP_MIN}px) {
    justify-content: flex-start;
  }
`;

const ThemeField = styled.div`
  width: 100%;
`;

const ThemeSelectWrap = styled.div`
  width: 100%;

  & > div {
    display: block;
    width: 100%;
  }

  select {
    width: 100%;
    box-sizing: border-box;
    font-size: ${({ theme }) => theme.fontSize.sm};
    padding: ${({ theme }) => theme.sizes.base};
    border-radius: ${({ theme }) => theme.radius.form};
  }
`;

const GiftNoteField = styled.div`
  width: 100%;
`;

const GiftNoteHint = styled.p`
  margin: ${({ theme }) => theme.sizes.x3s} 0 0;
  font-size: ${({ theme }) => theme.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.4;
`;

const HiddenFileInput = styled.input`
  display: none;
`;

const FileUploadButton = styled.label`
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: ${({ theme }) => theme.sizes.base};
  border: 2px dashed ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.form};
  background: ${({ theme }) => theme.colors.card};
  color: ${({ theme }) => theme.colors.textStrong};
  font-size: ${({ theme }) => theme.fontSize.sm};
  font-weight: ${({ theme }) => theme.weights.regular};
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s ease;

  &:hover {
    border-color: ${({ theme }) => theme.colors.borderHover};
  }
`;

const FileHintRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.sizes.sm};
  margin: ${({ theme }) => theme.sizes.x3s} 0 0;
`;

const FileNameHint = styled.span`
  font-size: ${({ theme }) => theme.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  word-break: break-word;
  min-width: 0;
`;

const ActionButtons = styled.div`
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.sizes.base};
  width: 100%;

  & > button {
    flex: 1 1 calc(33.333% - ${({ theme }) => theme.sizes.base});
    min-width: 0;
    min-height: 44px;
    width: auto;
    padding-block: ${({ theme }) => theme.sizes.xs};
    padding-inline: ${({ theme }) => theme.sizes.sm};
    font-size: ${({ theme }) => theme.fontSize.sm};
  }

  @media (max-width: ${DESKTOP_MIN - 1}px) {
    flex-direction: column;

    & > button {
      flex: 1 1 auto;
      width: 100%;
      padding-block: ${({ theme }) => theme.sizes.x2s};
      padding-inline: ${({ theme }) => theme.sizes.xl};
      font-size: ${({ theme }) => theme.fontSize.base};
    }
  }
`;

const QrExportHost = styled.div`
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
`;

const GenerateGiftCard = () => {
  const { setActiveStep, giftingLink } = useContext(StoreContext);
  const [cardStyle, setCardStyle] = useState(DEFAULT_CARD_TEMPLATE_ID);
  const activeTemplate = getCardTemplateById(cardStyle);
  const [giftNote, setGiftNote] = useState("");
  const [textColor, setTextColor] = useState("auto");
  const [customBackgroundImage, setCustomBackgroundImage] = useState("");
  const [customImageName, setCustomImageName] = useState("");
  const [qrColor, setQrColor] = useState("auto");
  const [downloading, setDownloading] = useState(false);
  const [downloadingQr, setDownloadingQr] = useState(false);
  const cardExportRef = useRef<HTMLDivElement>(null);
  const qrExportRef = useRef<HTMLCanvasElement>(null);
  const isUploadCustom = cardStyle === "";
  const backgroundImage = activeTemplate
    ? getCardTemplateBackgroundUrl(activeTemplate)
    : customBackgroundImage;
  const qrFgColor =
    qrColor === "auto" ? getCardTemplateQrColor(activeTemplate) : qrColor;
  const cardTextColor =
    textColor === "auto" ? getCardTemplateTextColor(activeTemplate) : textColor;

  useEffect(() => {
    loadGiftCardFonts();
  }, []);

  useEffect(() => {
    if (giftingLink) {
      preloadGiftQrLogo();
    }
  }, [giftingLink]);

  const goBackToFund = () => {
    setActiveStep(WIZARD_STEP.FUND);
  };

  const handleCustomImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.type === "image/svg+xml") {
      toast("SVG is not supported. Please use PNG, JPG, or WebP.");
      event.target.value = "";
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.");
      event.target.value = "";
      return;
    }

    const input = event.target;

    const reader = new FileReader();
    reader.onload = () => {
      setCustomBackgroundImage(String(reader.result));
      setCustomImageName(file.name);
      input.value = "";
    };
    reader.onerror = () => {
      toast("Could not read image. Please try again.");
      input.value = "";
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadImage = async () => {
    if (!cardExportRef.current || downloading) {
      return;
    }
    if (!backgroundImage) {
      toast("Upload a background image first.");
      return;
    }

    setDownloading(true);
    try {
      const filename = activeTemplate
        ? `${activeTemplate.id}.png`
        : "gift-card-custom.png";
      await downloadGiftCardImage(cardExportRef.current, filename);
      toast("Gift card image saved.");
    } catch {
      toast("Could not save image. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyGiftingLink = async () => {
    if (!giftingLink) {
      toast("Gifting link is not available yet.");
      return;
    }

    try {
      await copy(giftingLink);
      toast("Gifting link copied to clipboard.");
    } catch {
      toast("Could not copy link. Please try again.");
    }
  };

  const handleDownloadQrCode = async () => {
    if (!giftingLink || downloadingQr) {
      return;
    }

    const canvas = qrExportRef.current;
    if (!canvas) {
      toast("QR code is not available yet.");
      return;
    }

    setDownloadingQr(true);
    try {
      await preloadGiftQrLogo();
      await waitForQrCanvasPaint();
      downloadQrCodeImage(canvas, "gift-qr.png");
      toast("QR code saved.");
    } catch {
      toast("Could not save QR code. Please try again.");
    } finally {
      setDownloadingQr(false);
    }
  };

  return (
    <PageLayout>
      <PageTop>
        <BackNavButton type="button" onClick={goBackToFund} aria-label="Back">
          <img src={BackIcon} alt="" />
        </BackNavButton>
      </PageTop>
      <GiftCardContainer>
        <ContentGrid>
          <PreviewColumn>
            <PreviewHeading>Preview</PreviewHeading>
            <GiftCardPreview>
              <GiftCard
                ref={cardExportRef}
                backgroundImage={backgroundImage}
                note={giftNote}
                giftingLink={giftingLink}
                qrColor={qrFgColor}
                textColor={cardTextColor}
              />
            </GiftCardPreview>
            {giftingLink ? (
              <QrDomainNote>
                <li>
                  The QR code contains a URL of{" "}
                  <QrDomainHighlight>{QR_DOMAIN}</QrDomainHighlight>. ☝️
                </li>
                <li>No sign-up or app install required to claim.</li>
              </QrDomainNote>
            ) : null}
            {activeTemplate && hasTemplateAttribution(activeTemplate) ? (
              <TemplateAttribution>
                Template by{" "}
                <a
                  href={activeTemplate.authorProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {activeTemplate.authorHandle}
                </a>
              </TemplateAttribution>
            ) : null}
          </PreviewColumn>

          <SettingsColumn>
            <SettingsHeader>
              <SettingsStepTitle step={3}>Generate Gift Card</SettingsStepTitle>
              <WizardStepSummary>
                {isUploadCustom
                  ? "Upload your image, add a note, and download your gift card"
                  : "Choose a card style, add a note, and download your gift card"}
              </WizardStepSummary>
            </SettingsHeader>

            <ThemeField>
              <Label htmlFor="gift-card-style">Card Style</Label>
              <ThemeSelectWrap>
                <Select
                  id="gift-card-style"
                  value={cardStyle}
                  onChange={(e) => {
                    setCardStyle(e.target.value);
                    setCustomBackgroundImage("");
                    setCustomImageName("");
                  }}
                >
                  {CARD_STYLE_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </ThemeSelectWrap>
            </ThemeField>

            {isUploadCustom ? (
              <ThemeField>
                <Label htmlFor="gift-card-background">Background Image</Label>
                <HiddenFileInput
                  id="gift-card-background"
                  type="file"
                  accept="image/*"
                  onChange={handleCustomImageChange}
                />
                <FileUploadButton htmlFor="gift-card-background">
                  {customBackgroundImage
                    ? "Replace background image"
                    : "Upload background image"}
                </FileUploadButton>
                <FileHintRow>
                  <FileNameHint>
                    {customImageName || "PNG, JPG, or WebP"}
                  </FileNameHint>
                </FileHintRow>
              </ThemeField>
            ) : null}

            <ThemeField>
              <Label id="gift-card-qr-color-label">QR Code Color</Label>
              <ColorPicker
                labelledBy="gift-card-qr-color-label"
                value={qrColor}
                onChange={setQrColor}
                allowWhite={false}
              />
            </ThemeField>

            <ThemeField>
              <Label id="gift-card-text-color-label">Text Color</Label>
              <ColorPicker
                labelledBy="gift-card-text-color-label"
                value={textColor}
                onChange={setTextColor}
              />
            </ThemeField>

            <GiftNoteField>
              <Label>Gift Note</Label>
              <GiftNoteEditor onChange={setGiftNote} />
              <GiftNoteHint>
                Use spaces and line breaks to position your gift note.
              </GiftNoteHint>
            </GiftNoteField>

            <ActionButtons>
              <Button
                type="button"
                $size="block"
                disabled={downloading || !backgroundImage}
                onClick={handleDownloadImage}
                data-umami-event="download-gift-card"
              >
                {downloading ? "Saving…" : "Download Gift Card"}
              </Button>
              <Button
                type="button"
                $size="block"
                disabled={!giftingLink || downloadingQr}
                onClick={handleDownloadQrCode}
                data-umami-event="download-qr-code"
              >
                {downloadingQr ? "Saving…" : "Download QR Code"}
              </Button>
              <Button
                type="button"
                $size="block"
                disabled={!giftingLink}
                onClick={handleCopyGiftingLink}
                data-umami-event="copy-gifting-link"
              >
                Copy Gift Link
              </Button>
            </ActionButtons>
          </SettingsColumn>
        </ContentGrid>
      </GiftCardContainer>
      <QrExportHost aria-hidden="true">
        {giftingLink ? (
          <QRCodeCanvas
            ref={qrExportRef}
            value={giftingLink}
            size={GIFT_QR_EXPORT_SIZE}
            level="H"
            marginSize={4}
            fgColor={qrFgColor}
            bgColor="#ffffff"
            imageSettings={getGiftQrImageSettings(GIFT_QR_EXPORT_SIZE)}
          />
        ) : null}
      </QrExportHost>
    </PageLayout>
  );
};

export default GenerateGiftCard;
