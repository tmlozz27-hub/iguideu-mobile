import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiPost } from "../config/api";

type ReportType = "profile" | "photo" | "video" | "message";

type Props = {
  lang: "es" | "en";
  type: ReportType;
  guideId?: string;
  mediaUrl?: string;
  messageId?: string;
  autoOpen?: boolean;
  onReported?: () => void;
};

const reasons = [
  {
    value: "offensive_content",
    es: "Contenido ofensivo",
    en: "Offensive content",
  },
  {
    value: "harassment",
    es: "Acoso o abuso",
    en: "Harassment or abuse",
  },
  {
    value: "sexual_content",
    es: "Contenido sexual inapropiado",
    en: "Inappropriate sexual content",
  },
  {
    value: "violence",
    es: "Violencia o amenazas",
    en: "Violence or threats",
  },
  {
    value: "discrimination",
    es: "Discriminación",
    en: "Discrimination",
  },
  {
    value: "fraud",
    es: "Fraude o engaño",
    en: "Fraud or deception",
  },
  {
    value: "illegal_content",
    es: "Contenido ilegal",
    en: "Illegal content",
  },
  {
    value: "other",
    es: "Otro motivo",
    en: "Other reason",
  },
] as const;

const copy = {
  es: {
    profile: "Denunciar perfil",
    photo: "Denunciar fotografía",
    video: "Denunciar video",
    message: "Denunciar mensaje",
    title: "Denunciar contenido",
    subtitle: "Seleccioná el motivo de tu denuncia.",
    details: "Información adicional",
    placeholder: "Describí lo sucedido...",
    send: "Enviar denuncia",
    cancel: "Cancelar",
    successTitle: "Denuncia recibida",
    successMessage:
      "Gracias por informarnos. Nuestro equipo revisará tu denuncia dentro de las próximas 24 horas.",
    errorTitle: "No se pudo enviar",
    errorMessage:
      "No pudimos confirmar tu denuncia. Intentá nuevamente.",
    requiredReason: "Seleccioná un motivo.",
    requiredDetails: "Describí el motivo de tu denuncia.",
    privacy:
      "Tu denuncia será tratada de forma confidencial por nuestro equipo.",
    ok: "Aceptar",
  },
  en: {
    profile: "Report profile",
    photo: "Report photo",
    video: "Report video",
    message: "Report message",
    title: "Report content",
    subtitle: "Select the reason for your report.",
    details: "Additional information",
    placeholder: "Describe what happened...",
    send: "Submit report",
    cancel: "Cancel",
    successTitle: "Report received",
    successMessage:
      "Thank you for letting us know. Our team will review your report within 24 hours.",
    errorTitle: "Unable to submit",
    errorMessage:
      "We could not confirm your report. Please try again.",
    requiredReason: "Select a reason.",
    requiredDetails: "Describe the reason for your report.",
    privacy:
      "Your report will be handled confidentially by our team.",
    ok: "OK",
  },
};

export default function ReportContentButton({
  lang,
  type,
  guideId,
  mediaUrl,
  messageId,
  autoOpen = false,
  onReported,
}: Props) {
  const t = copy[lang];

  const [visible, setVisible] = useState(autoOpen);
  useEffect(() => { if (autoOpen) setVisible(true); }, [autoOpen]);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  const submitting = useRef(false);

  const validId = (value?: string) =>
    /^[a-fA-F0-9]{24}$/.test(value || "");

  const validTarget =
    type === "message"
      ? validId(messageId)
      : validId(guideId) &&
        (type === "profile" || Boolean(mediaUrl?.trim()));

  if (Platform.OS !== "ios" || !validTarget) {
    return null;
  }

  function openReport() {
    if (submitting.current) return;

    setReason("");
    setDetails("");
    setVisible(true);
  }

  function closeReport() {
    if (submitting.current) return;

    setVisible(false);
  }

  async function submitReport() {
    if (submitting.current) return;

    if (!reason) {
      Alert.alert(t.title, t.requiredReason);
      return;
    }

    if (reason === "other" && !details.trim()) {
      Alert.alert(t.title, t.requiredDetails);
      return;
    }

    submitting.current = true;
    setSending(true);

    try {
      const payload = {
        type,
        reason,
        details: details.trim(),
        ...(type === "message"
          ? { messageId }
          : { guideId }),
        ...(type === "photo" || type === "video"
          ? { mediaUrl }
          : {}),
      };

      const result = await apiPost(
        "/api/moderation/reports",
        payload
      );

      if ((result as any)?.ok !== true) {
        throw new Error("REPORT_NOT_CONFIRMED");
      }

      setVisible(false);
      setReason("");
      setDetails("");
      onReported?.();

      Alert.alert(
        t.successTitle,
        t.successMessage,
        [{ text: t.ok }]
      );
    } catch {
      Alert.alert(
        t.errorTitle,
        t.errorMessage,
        [{ text: t.ok }]
      );
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  return (
    <>
      {!autoOpen && (<Pressable
        accessibilityRole="button"
        accessibilityLabel={t[type]}
        onPress={openReport}
        style={{
          alignSelf: "center",
          minHeight: 44,
          justifyContent: "center",
          paddingHorizontal: 14,
          paddingVertical: 8,
          marginTop: 4,
        }}
      >
        <Text
          style={{
            color: "#93c5fd",
            fontSize: 13,
            fontWeight: "600",
            textDecorationLine: "underline",
            textAlign: "center",
          }}
        >
          {t[type]}
        </Text>
      </Pressable>)}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeReport}
      >
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: "rgba(4,19,39,0.88)",
          }}
        >
          <KeyboardAvoidingView
            behavior="padding"
            style={{ flex: 1 }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: "center",
                alignItems: "center",
                padding: 20,
              }}
            >
              <View
                style={{
                  width: "100%",
                  maxWidth: 540,
                  borderRadius: 26,
                  padding: 22,
                  backgroundColor: "#102D50",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.18)",
                }}
              >
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: 23,
                    fontWeight: "800",
                    textAlign: "center",
                  }}
                >
                  {t.title}
                </Text>

                <Text
                  style={{
                    color: "#dbeafe",
                    fontSize: 14,
                    marginTop: 10,
                    marginBottom: 18,
                    textAlign: "center",
                  }}
                >
                  {t.subtitle}
                </Text>

                {reasons.map((item) => {
                  const selected = reason === item.value;

                  return (
                    <Pressable
                      key={item.value}
                      accessibilityRole="radio"
                      accessibilityState={{
                        checked: selected,
                        disabled: sending,
                      }}
                      disabled={sending}
                      onPress={() => setReason(item.value)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        minHeight: 46,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        marginBottom: 7,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: selected
                          ? "#60a5fa"
                          : "rgba(255,255,255,0.15)",
                        backgroundColor: selected
                          ? "rgba(12,108,242,0.25)"
                          : "rgba(255,255,255,0.06)",
                      }}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 2,
                          borderColor: "#93c5fd",
                          justifyContent: "center",
                          alignItems: "center",
                          marginRight: 12,
                        }}
                      >
                        {selected && (
                          <View
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 5,
                              backgroundColor: "#60a5fa",
                            }}
                          />
                        )}
                      </View>

                      <Text
                        style={{
                          flex: 1,
                          color: "#ffffff",
                          fontSize: 14,
                          fontWeight: "600",
                        }}
                      >
                        {item[lang]}
                      </Text>
                    </Pressable>
                  );
                })}

                <Text
                  style={{
                    color: "#dbeafe",
                    fontSize: 14,
                    fontWeight: "600",
                    marginTop: 12,
                    marginBottom: 8,
                  }}
                >
                  {t.details}
                </Text>

                <TextInput
                  value={details}
                  onChangeText={setDetails}
                  editable={!sending}
                  accessibilityLabel={t.details}
                  placeholder={t.placeholder}
                  placeholderTextColor="#94a3b8"
                  multiline
                  maxLength={1000}
                  textAlignVertical="top"
                  style={{
                    minHeight: 85,
                    borderRadius: 12,
                    padding: 12,
                    color: "#ffffff",
                    fontSize: 14,
                    backgroundColor: "rgba(255,255,255,0.08)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.18)",
                  }}
                />

                <Text
                  style={{
                    color: "#bfdbfe",
                    fontSize: 11,
                    textAlign: "right",
                    marginTop: 5,
                  }}
                >
                  {details.length}/1000
                </Text>

                <Text
                  style={{
                    color: "#bfdbfe",
                    fontSize: 12,
                    lineHeight: 18,
                    marginVertical: 12,
                    textAlign: "center",
                  }}
                >
                  {t.privacy}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  disabled={sending}
                  onPress={submitReport}
                  style={{
                    minHeight: 48,
                    borderRadius: 15,
                    backgroundColor: "#0C6CF2",
                    justifyContent: "center",
                    alignItems: "center",
                    opacity: sending ? 0.65 : 1,
                  }}
                >
                  {sending ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text
                      style={{
                        color: "#ffffff",
                        fontSize: 16,
                        fontWeight: "800",
                      }}
                    >
                      {t.send}
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  disabled={sending}
                  onPress={closeReport}
                  style={{
                    minHeight: 44,
                    marginTop: 8,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "#dbeafe",
                      fontSize: 14,
                      fontWeight: "600",
                    }}
                  >
                    {t.cancel}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </>
  );
}