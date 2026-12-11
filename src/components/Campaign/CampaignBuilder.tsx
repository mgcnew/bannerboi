import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ImagePlus,
  Plus,
  Trash2,
  MapPin,
  Eye,
  Layers,
} from "lucide-react";
import { useBanners } from "../../context/BannerContext";
import {
  BannerArtwork,
  CampaignBrief,
  CampaignOffer,
  CampaignTemplate,
} from "../../types/banner";
import {
  CAMPAIGN_TEMPLATES,
  campaignPreview,
  offerLimit,
  parsePrice,
  priceInput,
  validateCampaign,
} from "../../utils/campaignBuilder";
import { CampaignPreview } from "./CampaignPreview";

type OfferDraft = Omit<CampaignOffer, "price" | "oldPrice"> & {
  price: string;
  oldPrice: string;
};
const emptyOffer = (): OfferDraft => ({
  id: crypto.randomUUID(),
  name: "",
  price: "",
  oldPrice: "",
  unit: "kg",
  imageUrl: "",
});
const steps = ["Local da faixa", "Ofertas", "Modelo e revisão"];

export function CampaignBuilder({
  locationId,
  artwork,
  onCancel,
  onFinish,
  onDirtyChange,
}: {
  locationId?: string;
  artwork?: BannerArtwork;
  onCancel: () => void;
  onFinish: (locationId: string, brief: CampaignBrief) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { locations, catalogProducts } = useBanners();
  const previous = artwork?.design.campaign;
  const [step, setStep] = useState(previous ? 1 : 0);
  const [selectedLocation, setSelectedLocation] = useState(
    locationId || artwork?.locationId || locations[0].id,
  );
  const [headline, setHeadline] = useState(
    previous?.headline || "OFERTAS DA SEMANA",
  );
  const [subtitle, setSubtitle] = useState(
    previous?.subtitle ?? "PREÇO BAIXO TODOS OS DIAS",
  );
  const [validUntil, setValidUntil] = useState(previous?.validUntil || "");
  const [template, setTemplate] = useState<CampaignTemplate>(
    previous?.template || "classic",
  );
  const [offers, setOffers] = useState<OfferDraft[]>(
    previous
      ? previous.offers.map((o) => ({
          ...o,
          price: priceInput(o.price),
          oldPrice: o.oldPrice === undefined ? "" : priceInput(o.oldPrice),
        }))
      : [emptyOffer()],
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const errorBox = useRef<HTMLDivElement>(null);
  const location = locations.find((l) => l.id === selectedLocation)!;
  const brief = useMemo<CampaignBrief>(
    () => ({
      headline,
      subtitle,
      validUntil,
      template,
      offers: offers.map((o) => ({
        ...o,
        price: parsePrice(o.price) ?? 0,
        oldPrice: o.oldPrice.trim()
          ? (parsePrice(o.oldPrice) ?? NaN)
          : undefined,
      })),
    }),
    [headline, subtitle, validUntil, template, offers],
  );
  const preview = useMemo(
    () => campaignPreview(brief, location),
    [brief, location],
  );
  const dirty = () => {
    onDirtyChange(true);
    setErrors([]);
  };
  const updateOffer = (id: string, patch: Partial<OfferDraft>) => {
    dirty();
    setOffers((rows) =>
      rows.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    );
  };
  const goTo = (next: number) => {
    setErrors([]);
    setStep(next);
    document
      .querySelector(".campaign-page")
      ?.scrollTo({ top: 0, behavior: "instant" });
  };
  const report = (messages: string[]) => {
    setErrors(messages);
    requestAnimationFrame(() => errorBox.current?.focus());
  };
  const next = () => {
    if (step === 1) {
      const messages = validateCampaign(brief);
      if (messages.length) {
        report(messages);
        return;
      }
    }
    goTo(step + 1);
  };
  const finish = () => {
    const messages = validateCampaign(brief);
    if (messages.length) {
      setStep(1);
      report(messages);
      return;
    }
    setSubmitting(true);
    onFinish(selectedLocation, brief);
  };
  const upload = async (id: string, file?: File) => {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      report(["Use uma imagem PNG, JPG ou WebP de até 5 MB."]);
      return;
    }
    setUploading((rows) => [...rows, id]);
    try {
      const bitmap = await createImageBitmap(file);
      const factor = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
      const buffer = document.createElement("canvas");
      buffer.width = Math.round(bitmap.width * factor);
      buffer.height = Math.round(bitmap.height * factor);
      buffer
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, buffer.width, buffer.height);
      bitmap.close();
      updateOffer(id, { imageUrl: buffer.toDataURL("image/webp", 0.85) });
    } catch {
      report(["Não foi possível abrir essa imagem. Escolha outro arquivo."]);
    } finally {
      setUploading((rows) => rows.filter((row) => row !== id));
    }
  };
  return (
    <section
      className="campaign-page"
      aria-label={previous ? "Editar ofertas da campanha" : "Criar campanha"}
    >
      <div className="campaign-container">
        <div className="campaign-page-heading">
          <div>
            <p className="eyebrow">CRIAÇÃO GUIADA</p>
            <h1>
              {previous
                ? "Atualize as ofertas, mantenha sua arte."
                : "Das ofertas à faixa, em poucos passos."}
            </h1>
            <p>
              Informe os produtos. O modelo cuida das proporções e do
              posicionamento.
            </p>
          </div>
          <button className="secondary-action" onClick={onCancel}>
            <ArrowLeft size={16} />
            Voltar ao editor
          </button>
        </div>
        <ol className="campaign-steps" aria-label="Etapas da criação">
          {steps.map((label, index) => (
            <li key={label}>
              <button
                onClick={() => goTo(index)}
                disabled={index > step}
                aria-current={step === index ? "step" : undefined}
              >
                <span>{index < step ? <Check size={14} /> : index + 1}</span>
                {label}
              </button>
            </li>
          ))}
        </ol>
        {errors.length > 0 && (
          <div
            className="campaign-errors"
            role="alert"
            tabIndex={-1}
            ref={errorBox}
          >
            <strong>Confira antes de continuar</strong>
            <ul>
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}
        {step === 0 && (
          <div className="campaign-location-section">
            <div className="campaign-section-heading">
              <h2>Onde essa campanha vai aparecer?</h2>
              <p>
                As medidas já estão cadastradas. A composição se adapta ao local
                escolhido.
              </p>
            </div>
            <div className="location-options">
              {locations.map((loc) => (
                <button
                  className={`location-option ${loc.id === selectedLocation ? "selected" : ""}`}
                  key={loc.id}
                  disabled={!!previous && loc.id !== selectedLocation}
                  aria-pressed={loc.id === selectedLocation}
                  onClick={() => {
                    dirty();
                    setSelectedLocation(loc.id);
                  }}
                >
                  <div className="location-option-top">
                    <MapPin size={18} />
                    {loc.id === selectedLocation && <CheckCircle2 size={18} />}
                  </div>
                  <strong>{loc.name}</strong>
                  <span>{loc.positionLabel}</span>
                  <div
                    className={`location-shape ${loc.widthMeters > 3 ? "wide" : "portrait"}`}
                    aria-hidden="true"
                  />
                  <b>
                    {loc.widthMeters.toLocaleString("pt-BR")} ×{" "}
                    {loc.heightMeters.toLocaleString("pt-BR")} m
                  </b>
                </button>
              ))}
            </div>
            <p className="campaign-helper">
              <Layers size={16} />
              Você poderá ajustar cada elemento no editor depois de criar a
              campanha.
            </p>
          </div>
        )}
        {step !== 0 && (
          <div className="live-preview-section">
            <div className="preview-heading">
              <span>
                <Eye size={16} />
                Prévia da sua faixa
              </span>
              <span>
                {location.name} · {location.widthMeters.toLocaleString("pt-BR")}{" "}
                × {location.heightMeters.toLocaleString("pt-BR")} m
              </span>
            </div>
            <CampaignPreview artwork={preview} />
          </div>
        )}
        {step === 1 && (
          <>
            <div className="campaign-section-heading">
              <h2>O que vamos anunciar?</h2>
              <p>
                Edite os dados aqui. A faixa é montada automaticamente na
                prévia.
              </p>
            </div>
            <div className="campaign-fields">
              <label>
                Chamada principal
                <input
                  value={headline}
                  maxLength={80}
                  onChange={(e) => {
                    dirty();
                    setHeadline(e.target.value);
                  }}
                  placeholder="Ex.: Feirão do fim de semana"
                />
              </label>
              <label>
                Mensagem de apoio <span>(opcional)</span>
                <input
                  value={subtitle}
                  maxLength={100}
                  onChange={(e) => {
                    dirty();
                    setSubtitle(e.target.value);
                  }}
                  placeholder="Ex.: Qualidade e preço baixo"
                />
              </label>
              <label>
                Ofertas válidas até <span>(opcional)</span>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => {
                    dirty();
                    setValidUntil(e.target.value);
                  }}
                />
              </label>
            </div>
            <div className="offers-section">
              <div className="offers-heading">
                <h3>
                  Produtos da campanha <span>{offers.length}/6</span>
                </h3>
                <button
                  className="secondary-action"
                  disabled={offers.length >= 6}
                  onClick={() => {
                    dirty();
                    setOffers((rows) => [...rows, emptyOffer()]);
                  }}
                >
                  <Plus size={16} />
                  Adicionar oferta
                </button>
              </div>
              {offers.length === 0 ? (
                <div className="campaign-empty">
                  Adicione uma oferta para começar. Você pode escolher do
                  catálogo ou cadastrar os dados.
                </div>
              ) : (
                <div className="offers-table-scroll">
                  <table className="offers-table">
                    <thead>
                      <tr>
                        <th scope="col">Produto</th>
                        <th scope="col">
                          De (R$) <span>opcional</span>
                        </th>
                        <th scope="col">Por (R$)</th>
                        <th scope="col">Unidade</th>
                        <th scope="col">Foto</th>
                        <th scope="col">
                          <span className="sr-only">Ações</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {offers.map((offer, index) => (
                        <tr key={offer.id}>
                          <td>
                            <label
                              className="sr-only"
                              htmlFor={`offer-name-${offer.id}`}
                            >
                              Nome da oferta {index + 1}
                            </label>
                            <input
                              id={`offer-name-${offer.id}`}
                              value={offer.name}
                              maxLength={80}
                              onChange={(e) =>
                                updateOffer(offer.id, {
                                  name: e.target.value,
                                  catalogId: undefined,
                                })
                              }
                              placeholder="Nome do produto"
                            />
                            <select
                              aria-label={`Produto do catálogo ${index + 1}`}
                              value={offer.catalogId || ""}
                              onChange={(e) => {
                                const item = catalogProducts.find(
                                  (p) => p.id === e.target.value,
                                );
                                if (item)
                                  updateOffer(offer.id, {
                                    catalogId: item.id,
                                    name: item.name,
                                    price: priceInput(item.suggestedPrice),
                                    oldPrice: item.suggestedOldPrice
                                      ? priceInput(item.suggestedOldPrice)
                                      : "",
                                    unit: item.unit,
                                    imageUrl: item.imageUrl,
                                  });
                              }}
                            >
                              <option value="">Escolher do catálogo…</option>
                              {catalogProducts.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td data-label="Preço anterior">
                            <input
                              aria-label={`Preço anterior da oferta ${index + 1}`}
                              inputMode="decimal"
                              value={offer.oldPrice}
                              maxLength={14}
                              placeholder="—"
                              onChange={(e) =>
                                updateOffer(offer.id, {
                                  oldPrice: e.target.value,
                                })
                              }
                            />
                          </td>
                          <td data-label="Preço da oferta">
                            <input
                              aria-label={`Preço da oferta ${index + 1}`}
                              inputMode="decimal"
                              value={offer.price}
                              maxLength={14}
                              placeholder="0,00"
                              onChange={(e) =>
                                updateOffer(offer.id, { price: e.target.value })
                              }
                            />
                          </td>
                          <td data-label="Unidade">
                            <select
                              aria-label={`Unidade da oferta ${index + 1}`}
                              value={offer.unit}
                              onChange={(e) =>
                                updateOffer(offer.id, { unit: e.target.value })
                              }
                            >
                              <option value="kg">kg</option>
                              <option value="un">un</option>
                              <option value="pct">pct</option>
                              <option value="L">L</option>
                              <option value="">Sem</option>
                            </select>
                          </td>
                          <td>
                            <label className="offer-photo">
                              {offer.imageUrl ? (
                                <img
                                  src={offer.imageUrl}
                                  alt={`Foto de ${offer.name || "produto"}`}
                                />
                              ) : (
                                <ImagePlus size={23} />
                              )}
                              <span>
                                {uploading.includes(offer.id)
                                  ? "Preparando…"
                                  : offer.imageUrl
                                    ? "Trocar foto"
                                    : "Enviar foto"}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="sr-only"
                                aria-label={`Foto da oferta ${index + 1}`}
                                disabled={uploading.includes(offer.id)}
                                onChange={(e) => {
                                  void upload(offer.id, e.target.files?.[0]);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            {offer.imageUrl && (
                              <button
                                className="remove-photo"
                                onClick={() =>
                                  updateOffer(offer.id, { imageUrl: "" })
                                }
                                aria-label={`Remover foto da oferta ${index + 1}`}
                              >
                                Sem foto
                              </button>
                            )}
                          </td>
                          <td className="offer-row-actions">
                            <button
                              title="Subir oferta"
                              aria-label={`Subir oferta ${index + 1}`}
                              disabled={index === 0}
                              onClick={() => {
                                dirty();
                                setOffers((rows) => {
                                  const next = [...rows];
                                  [next[index - 1], next[index]] = [
                                    next[index],
                                    next[index - 1],
                                  ];
                                  return next;
                                });
                              }}
                            >
                              ↑
                            </button>
                            <button
                              title="Descer oferta"
                              aria-label={`Descer oferta ${index + 1}`}
                              disabled={index === offers.length - 1}
                              onClick={() => {
                                dirty();
                                setOffers((rows) => {
                                  const next = [...rows];
                                  [next[index + 1], next[index]] = [
                                    next[index],
                                    next[index + 1],
                                  ];
                                  return next;
                                });
                              }}
                            >
                              ↓
                            </button>
                            <button
                              aria-label={`Remover oferta ${index + 1}`}
                              title="Remover oferta"
                              onClick={() => {
                                dirty();
                                setOffers((rows) =>
                                  rows.filter((o) => o.id !== offer.id),
                                );
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {offers.length > offerLimit(location.widthMeters) && (
                <p className="campaign-density-note">
                  Para este formato, recomendamos até{" "}
                  {offerLimit(location.widthMeters)} ofertas. Dividir a campanha
                  em duas artes ajuda a manter os preços legíveis.
                </p>
              )}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="campaign-section-heading">
              <h2>Escolha o jeito de apresentar suas ofertas.</h2>
              <p>
                {template === "spotlight"
                  ? "A primeira oferta da tabela recebe mais espaço."
                  : "Todos os modelos se adaptam às medidas e à quantidade de produtos."}
              </p>
            </div>
            <div className="template-options">
              {CAMPAIGN_TEMPLATES.map((t) => (
                <button
                  className={`template-option ${template === t.id ? "selected" : ""}`}
                  key={t.id}
                  aria-pressed={template === t.id}
                  onClick={() => {
                    dirty();
                    setTemplate(t.id);
                  }}
                >
                  <CampaignPreview
                    compact
                    artwork={campaignPreview(
                      { ...brief, template: t.id },
                      location,
                    )}
                  />
                  <div>
                    <strong>{t.name}</strong>
                    {template === t.id && <CheckCircle2 size={17} />}
                    <p>{t.description}</p>
                  </div>
                </button>
              ))}
            </div>
            <div className="campaign-review">
              <CheckCircle2 size={19} />
              <div>
                <strong>
                  {offers.length}{" "}
                  {offers.length === 1 ? "oferta pronta" : "ofertas prontas"}{" "}
                  para criar sua faixa.
                </strong>
                <p>
                  {previous
                    ? "Alterações nos dados mantêm a posição dos elementos. Trocar o modelo ou a ordem/quantidade de ofertas recompõe a arte."
                    : "Nome, foto e preço seguem editáveis. Depois, use “Editar ofertas” para atualizar a campanha em tabela."}
                </p>
              </div>
              <button className="text-action" onClick={() => goTo(1)}>
                Revisar ofertas
              </button>
            </div>
          </>
        )}
        <div className="campaign-footer">
          <span>
            {step === 0
              ? "Nenhuma arte será criada até você concluir."
              : previous
                ? "As alterações só são aplicadas ao salvar."
                : "Você poderá continuar refinando no editor."}
          </span>
          <div>
            {step > 0 && (
              <button
                className="secondary-action"
                onClick={() => goTo(step - 1)}
              >
                <ArrowLeft size={16} />
                Voltar
              </button>
            )}
            {step < 2 ? (
              <button
                className="primary-action"
                onClick={next}
                disabled={uploading.length > 0}
              >
                Continuar
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                className="primary-action"
                onClick={finish}
                disabled={submitting || uploading.length > 0}
              >
                <Check size={16} />
                {previous ? "Salvar alterações" : "Criar faixa e abrir editor"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
