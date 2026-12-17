"use client";

import { Button, ConfirmationModal, toast, useConfig, useDocumentInfo, useForm, useLocale, useModal, useTranslation } from "@payloadcms/ui";
import { requests } from "@payloadcms/ui/shared";
import { formatAdminURL } from "payload/shared";
import React, { useCallback } from "react";
import { estadoDelSitio, ofreceVolverALoPublicado } from "../editorDelSitio";

/**
 * El estado del sitio en la barra de guardar (`admin.components.edit.Status` de `sitios`), en lugar del `Status` de
 * Payload 3.93.0 (`@payloadcms/ui/dist/elements/Status/index.js`). Hace lo mismo, con dos diferencias:
 * - «Volver a lo publicado» se ofrece solo a quien puede publicar (`ofreceVolverALoPublicado`): es guardar lo publicado
 *   como publicado, y sin `sitio.publicar` respondía 403.
 * - Entre el estado y esa acción no va la raya larga de Payload (las reglas anti-IA no la admiten en nada visible).
 * La acción es la misma de Payload: lee lo publicado y lo guarda de nuevo, y deja el formulario con eso.
 */
export function EstadoDelSitio(): React.ReactElement | null {
  const {
    id,
    collectionSlug,
    docPermissions,
    hasPublishedDoc,
    hasPublishPermission,
    incrementVersionCount,
    isTrashed,
    setMostRecentVersionIsAutosaved,
    setUnpublishedVersionCount,
    unpublishedVersionCount,
  } = useDocumentInfo();
  const { toggleModal } = useModal();
  const { config } = useConfig();
  const { reset } = useForm();
  const { code: locale } = useLocale();
  const { i18n, t } = useTranslation();
  const modal = `confirmar-volver-${String(id)}`;

  const estado = estadoDelSitio({ hayPublicado: hasPublishedDoc, versionesSinPublicar: unpublishedVersionCount, enLaPapelera: Boolean(isTrashed) });
  const ofrecer = !isTrashed && ofreceVolverALoPublicado(estado, { puedeEditar: Boolean(docPermissions?.update), puedePublicar: Boolean(hasPublishPermission) });

  const volver = useCallback(async () => {
    const url = formatAdminURL({ apiRoute: config.routes.api, path: `/${String(collectionSlug)}/${String(id)}?locale=${locale}&fallback-locale=null&depth=0` });
    const cabeceras = { "Accept-Language": i18n.language, "Content-Type": "application/json" };
    const publicado: unknown = await requests.get(url, { headers: cabeceras }).then((respuesta) => respuesta.json());
    const respuesta = await requests.patch(url, { body: JSON.stringify(publicado), headers: cabeceras });
    const cuerpo = (await respuesta.json().catch(() => ({}))) as { doc?: Record<string, unknown>; message?: string; errors?: Array<{ message?: string }> };
    if (respuesta.status === 200) {
      void reset(cuerpo.doc);
      toast.success(cuerpo.message);
      incrementVersionCount();
      setMostRecentVersionIsAutosaved(false);
      setUnpublishedVersionCount(0);
      return;
    }
    toast.error(cuerpo.errors?.[0]?.message ?? t("error:revertingDocument"));
  }, [collectionSlug, config.routes.api, i18n.language, id, incrementVersionCount, locale, reset, setMostRecentVersionIsAutosaved, setUnpublishedVersionCount, t]);

  return (
    <div className="status axs-estado-del-sitio" title={`${t("version:status")}: ${t(`version:${estado}`)}`}>
      <div className="status__value-wrap">
        <span className="status__label">{t("version:status")}: </span>
        <span className="status__value">{t(`version:${estado}`)}</span>
        {ofrecer ? (
          <>
            <Button buttonStyle="none" className="status__action axs-estado-del-sitio__volver" id="action-revert-to-published" onClick={() => toggleModal(modal)}>
              {t("version:revertToPublished")}
            </Button>
            <ConfirmationModal
              body={t("version:aboutToRevertToPublished")}
              confirmingLabel={t("version:reverting")}
              heading={t("version:confirmRevertToSaved")}
              modalSlug={modal}
              onConfirm={() => volver()}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
