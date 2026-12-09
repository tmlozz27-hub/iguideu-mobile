import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiPost } from "@/config/api";

const LANG_KEY = "iguideu_lang";
const TOKEN_KEY = "iguideu_token";
const USER_EMAIL_KEY = "iguideu_user_email";
const USER_ROLE_KEY = "iguideu_user_role";

const copy = {
  es: {
    subtitle: "Tu guia personal de turismo",
    create: "Crear cuenta",
    complete: "Completa tus datos",
    name: "Nombre",
    email: "Correo electronico",
    password: "Contrasena",
    confirm: "Confirmar contrasena",
    creating: "Creando...",
    createBtn: "Crear cuenta",
    already: "Ya tenes cuenta? Iniciar sesion",
    error: "Error",
    fields: "Completa todos los campos",
    mismatch: "Las contrasenas no coinciden",
    registerError: "No se pudo registrar",
    created: "Cuenta creada",
    connectError: "No se pudo conectar",
    back: "Volver",
    acceptLegal: "Acepto los terminos y la privacidad",
    terms: "Terminos y condiciones",
    privacy: "Politica de privacidad",
    legalRequired: "Debes aceptar los terminos y la politica de privacidad antes de continuar.",
  },
  en: {
    subtitle: "Your personal travel guide",
    create: "Create account",
    complete: "Complete your information",
    name: "Name",
    email: "Email",
    password: "Password",
    confirm: "Confirm password",
    creating: "Creating...",
    createBtn: "Create account",
    already: "Already have an account? Sign in",
    error: "Error",
    fields: "Complete all fields",
    mismatch: "Passwords do not match",
    registerError: "Could not register",
    created: "Account created",
    connectError: "Could not connect",
    back: "Back",
    acceptLegal: "I accept the terms and privacy policy",
    terms: "Terms and conditions",
    privacy: "Privacy policy",
    legalRequired: "You must accept the terms and privacy policy before continuing.",
  }
};

export default function RegisterScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams();

  const userRole = role === "guide" ? "guide" : "traveler";

  const [lang, setLang] = useState<"es" | "en">("es");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const t = copy[lang];

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((savedLang) => {
      if (savedLang === "es" || savedLang === "en") {
        setLang(savedLang);
      }
    });
  }, []);

  const handleRegister = async () => {
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!name || !cleanEmail || !password || !confirm) {
      Alert.alert(t.error, t.fields);
      return;
    }

    if (password !== confirm) {
      Alert.alert(t.error, t.mismatch);
      return;
    }

    if (Platform.OS === "ios" && !acceptTerms) {
      Alert.alert(t.error, t.legalRequired);
      return;
    }

    try {
      setLoading(true);

      const savedLanguage = await AsyncStorage.getItem(LANG_KEY);
      const registrationLanguage =
        savedLanguage === "en" || savedLanguage === "es"
          ? savedLanguage
          : lang;

      const data = await apiPost("/api/auth/register", {
        name,
        email: cleanEmail,
        password,
        role: userRole,
        ...(Platform.OS === "ios" && acceptTerms ? { termsAccepted: true, termsVersion: "2026-12-05" } : {}),
        language: registrationLanguage,
      });

      if (!data?.ok) {
        Alert.alert(t.error, t.registerError);
        return;
      }

      const loginData = await apiPost("/api/auth/login", {
        email: cleanEmail,
        password,
      });

      const token = String(loginData?.token || "").trim();

      if (token) {
        await AsyncStorage.setItem(TOKEN_KEY, token);
        await AsyncStorage.setItem(USER_EMAIL_KEY, cleanEmail);
        await AsyncStorage.setItem(USER_ROLE_KEY, userRole);
      }

      Alert.alert("OK", t.created);

      if (userRole === "guide") {
        router.replace("/perfil-guia");
        return;
      }

      router.replace("/(tabs)");
    } catch {
      Alert.alert(t.error, t.connectError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#4B8FE8" }}>
      {Platform.OS === "ios" && (
        <Pressable
          onPress={() => router.replace("/select-role")}
          hitSlop={12}
          style={{
            position: "absolute",
            top: 44,
            left: 18,
            zIndex: 10,
            backgroundColor: "rgba(255,255,255,0.14)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.20)",
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 999
          }}
        >
          <Text style={{ color: "#ffffff", fontSize: 14, fontWeight: "800" }}>
            {t.back}
          </Text>
        </Pressable>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 18,
            }}
          >
            <View style={{ alignItems: "center", marginBottom: 24 }}>
              <Text style={{ fontSize: 28 }}>📍</Text>

              <Text style={{ color: "#fff", fontSize: 38, fontWeight: "800" }}>
                I GUIDE U
              </Text>

              <Text style={{ color: "#fff" }}>{t.subtitle}</Text>
            </View>

            <View
              style={{
                width: "100%",
                backgroundColor: "#fff",
                borderRadius: 28,
                padding: 20,
              }}
            >
              <Text style={{ fontSize: 28, fontWeight: "800", textAlign: "center" }}>
                {t.create}
              </Text>

              <Text style={{ textAlign: "center", marginBottom: 20, color: "#666" }}>
                {t.complete}
              </Text>

              <TextInput placeholder={t.name} placeholderTextColor="#374151" value={name} onChangeText={setName} style={input} />
              <TextInput placeholder={t.email} placeholderTextColor="#374151" value={email} onChangeText={setEmail} style={input} autoCapitalize="none" keyboardType="email-address" />
              <TextInput placeholder={t.password} placeholderTextColor="#374151" secureTextEntry value={password} onChangeText={setPassword} style={input} />
              <TextInput placeholder={t.confirm} placeholderTextColor="#374151" secureTextEntry value={confirm} onChangeText={setConfirm} style={input} />

              {Platform.OS === "ios" && (
                <View>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={t.acceptLegal}
                    accessibilityState={{
                      checked: acceptTerms,
                      disabled: loading,
                    }}
                    disabled={loading}
                    onPress={() => setAcceptTerms((prev) => !prev)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      minHeight: 44,
                    }}
                  >
                    <Text
                      style={{
                        color: "#173B6B",
                        fontSize: 20,
                        marginRight: 8,
                      }}
                    >
                      {acceptTerms ? "\u2611" : "\u2610"}
                    </Text>

                    <Text
                      style={{
                        flex: 1,
                        color: "#173B6B",
                        fontSize: 12,
                      }}
                    >
                      {t.acceptLegal}
                    </Text>
                  </Pressable>

                  <Text
                    style={{
                      textAlign: "center",
                      fontSize: 12,
                      color: "#173B6B",
                    }}
                  >
                    <Text
                      onPress={() => router.push("/legal/terms")}
                      style={{ textDecorationLine: "underline" }}
                    >
                      {t.terms}
                    </Text>

                    {" · "}

                    <Text
                      onPress={() => router.push("/legal/privacy")}
                      style={{ textDecorationLine: "underline" }}
                    >
                      {t.privacy}
                    </Text>
                  </Text>
                </View>
              )}

              <Pressable
                onPress={handleRegister}
                disabled={loading}
                style={{
                  backgroundColor: "#F4C63D",
                  padding: 18,
                  borderRadius: 14,
                  marginTop: 10,
                }}
              >
                <Text style={{ textAlign: "center", fontWeight: "800", fontSize: 20, color: "#fff" }}>
                  {loading ? t.creating : t.createBtn}
                </Text>
              </Pressable>

              <Pressable onPress={() => router.replace("/login")} style={{ marginTop: 16 }}>
                <Text style={{ textAlign: "center" }}>{t.already}</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const input = {
  borderWidth: 1,
  borderColor: "#ddd",
  borderRadius: 12,
  padding: 14,
  marginBottom: 12,
};