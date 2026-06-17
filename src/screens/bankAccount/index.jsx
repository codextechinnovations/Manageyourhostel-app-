// src/screens/BankAccount.js
import React, { useState, useCallback } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Image,
    Alert,
    ActivityIndicator,
    RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import * as FileSystem from "expo-file-system/legacy";
import { useFocusEffect } from "@react-navigation/native";

import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

const BankAccount = ({ navigation }) => {
    const [bankAccount, setBankAccount] = useState(null);
    
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchBankAccount();
        setRefreshing(false);
    };

    const fetchBankAccount = async () => {
        try {
            setLoading(true);
            const pgId = await getPgId();
            if (!pgId) {
                setLoading(false);
                return;
            }
            
            const res = await API.get(`/bank-accounts?pgId=${pgId}`);
            let accountData = null;
            
            if (res && res.data && res.data.data) {
                accountData = res.data.data;
            } else {
                accountData = null
            }
            setBankAccount(accountData);
        } catch (error) {
            console.error("Failed to fetch bank account:", error);
            setBankAccount(null);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchBankAccount();
        }, [])
    );

    const handleAddBankAccount = () => {
        navigation.navigate("AddBankAccount");
    };

    // Convert QR image to base64 using new FileSystem.base64() API
    const getQrDataUrl = async () => {
        if (!bankAccount?.qrCode && !bankAccount?.qr_code) return "";

        const qrCode = bankAccount.qrCode || bankAccount.qr_code;
        
        try {
            // If already a data URL, use as is
            if (qrCode.startsWith("data:image")) {
                return qrCode;
            }

            const base64 = await FileSystem.readAsStringAsync(qrCode, {
                encoding: "base64", // older FileSystem API [web:82][web:80]
            });

            return `data:image/png;base64,${base64}`;
        } catch (err) {
            console.warn("Failed to convert QR to base64, using raw src:", err);
            return qrCode; // fallback: still try raw URI
        }
    };

    const handleDeleteBankAccount = async () => {
        Alert.alert(
            "Delete Bank Account",
            "Are you sure you want to delete this bank account? This action cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const pgId = await getPgId();
                            await API.delete(`/bank-account?pgId=${pgId}`);
                            setBankAccount(null);
                        } catch (error) {
                            console.error("Delete failed:", error);
                            alert("Failed to delete bank account");
                        }
                    },
                },
            ]
        );
    };

    const buildPdfHtml = (qrSrc) => {
        if (!bankAccount) return "<h1>No Bank Details</h1>";

        const primary = "#1a1a4e";
        const secondary = "#2d2d7e";
        const accent = "#1e3a8a";

        return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Bank Account Details</title>
          <style>
            * { print-color-adjust: exact !important; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
              padding: 24px;
              color: #111827;
              background-color: #f3f4f6;
            }
            .card {
              background-color: #ffffff;
              border-radius: 12px;
              padding: 20px 16px 16px;
              box-shadow: 0 2px 6px rgba(0,0,0,0.08);
              border-top: 6px solid ${accent};
            }
            h1 {
              text-align: center;
              margin-bottom: 24px;
              color: ${primary};
            }
            .subtitle {
              text-align: center;
              color: ${secondary};
              margin-bottom: 8px;
              font-size: 14px;
              font-weight: 500;
            }
            .row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
              font-size: 14px;
            }
            .label {
              font-weight: 600;
              color: #4b5563;
              width: 40%;
            }
            .value {
              width: 60%;
              text-align: right;
              color: #111827;
            }
            .qr-wrapper {
              margin-top: 16px;
              text-align: center;
            }
            .qr-label {
              font-weight: 600;
              color: #4b5563;
              margin-bottom: 6px;
            }
            .qr-img {
              width: 600px;
              height: 600px;
              object-fit: contain;
            }
            .footer-note {
              font-size: 11px;
              color: #6b7280;
              text-align: center;
              margin-top: 16px;
            }
          </style>
        </head>
        <body>
          <h1>Bank Account Details</h1>
          <div class="card">
            <div class="row"><span class="label">PG / Owner</span><span class="value">${bankAccount.pgName || bankAccount.pg_name || ""}</span></div>
            <div class="row"><span class="label">Bank</span><span class="value">${bankAccount.bankName || bankAccount.bank_name || ""}</span></div>
            <div class="row"><span class="label">Branch</span><span class="value">${bankAccount.bankBranch || bankAccount.bank_branch || ""}</span></div>
            <div class="row"><span class="label">IFSC</span><span class="value">${bankAccount.ifscCode || bankAccount.ifsc_code || ""}</span></div>
            <div class="row"><span class="label">Account No</span><span class="value">${bankAccount.accountNumber || bankAccount.account_number || ""}</span></div>
            <div class="row"><span class="label">UPI ID</span><span class="value">${bankAccount.upiId || bankAccount.upi_id || ""}</span></div>

            ${qrSrc
                ? `
            <div class="qr-wrapper">
              <div class="qr-label">QR Code</div>
              <img class="qr-img" src="${qrSrc}" />
            </div>`
                : ""
            }
          </div>
          <p class="footer-note">
            Generated on ${new Date().toLocaleString()}
          </p>
        </body>
      </html>
    `;
    };

    const handleSharePdf = async () => {
        try {
            if (!bankAccount) {
                alert("No bank details to share.");
                return;
            }

            const canShare = await Sharing.isAvailableAsync();
            if (!canShare) {
                alert("Sharing is not available on this device.");
                return;
            }

            const qrSrc = await getQrDataUrl();
            const html = buildPdfHtml(qrSrc);

            const { uri } = await Print.printToFileAsync({ html });
            await Sharing.shareAsync(uri);
        } catch (error) {
            console.error("Error creating/sharing PDF:", error);
            alert("Unable to share PDF right now. Please try again.");
        }
    };

    if (loading) {
        return (
            <AppLayout
                title="Bank Details"
                navigation={navigation}
                showBack={true}
                hideBottom={true}
            >
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#1a1a4e" />
                </View>
            </AppLayout>
        );
    }

    return (
        <AppLayout
            title="Bank Details"
            navigation={navigation}
            showBack={true}
            hideBottom={true}
        >
            <View style={styles.container}>
                <ScrollView style={styles.scroll} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1a1a4e"]} />}>
                    {bankAccount ? (
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Bank Account Linked</Text>

                            <View style={styles.detailRow}>
                                <Text style={styles.label}>PG / Owner</Text>
                                <Text style={styles.value}>{bankAccount.pgName || bankAccount.pg_name}</Text>
                            </View>

                            {(bankAccount.bankName || bankAccount.bank_name) && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.label}>Bank</Text>
                                    <Text style={styles.value}>{bankAccount.bankName || bankAccount.bank_name}</Text>
                                </View>
                            )}

                            {(bankAccount.bankBranch || bankAccount.bank_branch) && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.label}>Branch</Text>
                                    <Text style={styles.value}>{bankAccount.bankBranch || bankAccount.bank_branch}</Text>
                                </View>
                            )}

                            {(bankAccount.ifscCode || bankAccount.ifsc_code) && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.label}>IFSC</Text>
                                    <Text style={styles.value}>{bankAccount.ifscCode || bankAccount.ifsc_code}</Text>
                                </View>
                            )}

                            {(bankAccount.accountNumber || bankAccount.account_number) && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.label}>Account No</Text>
                                    <Text style={styles.value}>{bankAccount.accountNumber || bankAccount.account_number}</Text>
                                </View>
                            )}

                            {(bankAccount.upiId || bankAccount.upi_id) && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.label}>UPI ID</Text>
                                    <Text style={styles.value}>{bankAccount.upiId || bankAccount.upi_id}</Text>
                                </View>
                            )}

                            {(bankAccount.qrCode || bankAccount.qr_code) && (
                                <View style={styles.qrSection}>
                                    <Text style={styles.label}>QR Code</Text>
                                    <Image
                                        source={{ uri: bankAccount.qrCode || bankAccount.qr_code }}
                                        style={styles.qrPreview}
                                    />
                                </View>
                            )}
                            
                           
                        </View>
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyTitle}>No Bank Account Yet</Text>
                            <Text style={styles.emptyText}>
                                Please add your bank account so we can process payments.
                            </Text>

                            <TouchableOpacity onPress={handleAddBankAccount}>
                                <LinearGradient
                                    colors={PRIMARY_GRADIENT}
                                    style={styles.gradientButton}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                >
                                    <Text style={styles.gradientButtonText}>
                                        Add Bank Account
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>

                {bankAccount && (
                    <View style={styles.footer}>
                       
                        <TouchableOpacity style={styles.footerButton} onPress={handleSharePdf}>
                            <LinearGradient
                                colors={["#1a1a4e", "#2d2d7e", "#1e3a8a"]}
                                style={styles.footerGradient}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                            >
                                <Text style={styles.footerButtonText}>
                                    Share Bank Details PDF
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </AppLayout>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scroll: {
        flex: 1,
        backgroundColor: "#f8f9fa",
    },
    deleteButton: {
        marginTop: 16,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#ef4444",
        alignItems: "center",
    },

    deleteButtonText: {
        color: "#ef4444",
        fontWeight: "600",
        fontSize: 14,
    },
    content: {
        flexGrow: 1,
        padding: 16,
        paddingBottom: 80,
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: {
        fontSize: 16,
        color: "#666",
    },
    card: {
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#111",
        marginBottom: 12,
    },
    detailRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 10,
    },
    label: {
        fontSize: 14,
        color: "#666",
        fontWeight: "500",
    },
    value: {
        fontSize: 14,
        color: "#111",
        fontWeight: "600",
    },
    qrSection: {
        alignItems: "center",
        marginTop: 12,
    },
    qrPreview: {
        width: 140,
        height: 140,
        borderRadius: 12,
        marginTop: 6,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: "600",
        color: "#111",
        marginBottom: 8,
        textAlign: "center",
    },
    emptyText: {
        fontSize: 14,
        color: "#666",
        textAlign: "center",
        marginBottom: 24,
        paddingHorizontal: 16,
    },
    gradientButton: {
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 24,
        alignItems: "center",
    },
    gradientButtonText: {
        fontSize: 16,
        fontWeight: "600",
        color: "#fff",
    },
    footer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: "#ffffff",
        borderTopWidth: 1,
        borderTopColor: "#e5e7eb",
    },
    footerButton: {
        width: "100%",
    },
    footerGradient: {
        borderRadius: 999,
        paddingVertical: 14,
        alignItems: "center",
        justifyContent: "center",
    },
    footerButtonText: {
        fontSize: 15,
        fontWeight: "600",
        color: "#ffffff",
    },
});

export default BankAccount;