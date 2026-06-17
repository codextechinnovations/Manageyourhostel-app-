import React, { Suspense, lazy } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, View } from "react-native";

const LoginScreen = lazy(() => import("../screens/LoginScreen"));
const SignupScreen = lazy(() => import("../screens/SignupScreen"));
const PlanExpiredScreen = lazy(() => import("../screens/PlanExpiredScreen"));
const DashboardScreen = lazy(() => import("../screens/DashboardScreen"));
const TenantsScreen = lazy(() => import("../screens/TenantsScreen"));
const AddTenents = lazy(() => import("../screens/tenents/addTenents"));
const TenentDetail = lazy(() => import("../screens/tenents/TenentDetail"));
const CheckinRequest = lazy(() => import("../screens/tenents/checkinRequest"));
const CheckinRequestDetail = lazy(() => import("../screens/tenents/checkinRequestDetail"));



// Room 
const Room = lazy(() => import("../screens/room/index"));
const AddRoom = lazy(() => import("../screens/room/Addroom"));
const RoomDetail = lazy(() => import("../screens/room/detail"));

// Payment 
const Payment = lazy(() => import("../screens/payment/index"));
const AddPayment = lazy(() => import("../screens/payment/add"));

// Expenses 

const Expenses = lazy(() => import("../screens/expenses/index"));
const AddExpenses = lazy(() => import("../screens/expenses/add"));

const Reports = lazy(() => import("../screens/reports/index"));

// Support 

const Support = lazy(() => import("../screens/support/index"));
const Request = lazy(() => import("../screens/support/raisearequiest"));
const FAQ = lazy(() => import("../screens/support/faq"));
const AgentChat = lazy(() => import("../screens/support/chatwithagent"));

// Profile

const MyProfile = lazy(() => import("../screens/profile/index"));
const EditProfile = lazy(() => import("../screens/profile/edit"));
const Notification = lazy(() => import("../screens/notifications/index"));
const SplashScreen = lazy(() => import("../screens/splash/splashScreen"));
const BankAccount = lazy(() => import("../screens/bankAccount/index"));
const AddBankAccount = lazy(() => import("../screens/bankAccount/AddBankAccount"));
const SendNotice = lazy(() => import("../screens/notice/index"));
const FoodMenu = lazy(() => import("../screens/foodMenu/index"));
const EditFoodMenu = lazy(() => import("../screens/foodMenu/EditFoodMenu"));
const SecurityDeposits = lazy(() => import("../screens/SecurityDepositsScreen"));

const CommingSoon = lazy(() => import("../components/comingsoon"));
const ImageViewer = lazy(() => import("../screens/ImageViewer"));


const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Suspense
      fallback={
        <View style={{ flex: 1, justifyContent: "center" }}>
          <ActivityIndicator size="large" />
        </View>
      }
    >
      <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="PlanExpired" component={PlanExpiredScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="Tenents" component={TenantsScreen} />
        <Stack.Screen name="AddTenent" component={AddTenents} />
        <Stack.Screen name="TenentDetail" component={TenentDetail} />
        <Stack.Screen name="CheckinRequest" component={CheckinRequest} />
        <Stack.Screen name="CheckinRequestDetail" component={CheckinRequestDetail} />



        {/* Room  */}

        <Stack.Screen name="Room" component={Room} />
        <Stack.Screen name="AddRoom" component={AddRoom} />
        <Stack.Screen name="RoomDetail" component={RoomDetail} />

        {/* Payment  */}

        <Stack.Screen name="Payment" component={Payment} />
        <Stack.Screen name="AddPayment" component={AddPayment} />

        {/* Expenses  */}

        <Stack.Screen name="Expenses" component={Expenses} />
        <Stack.Screen name="AddExpenses" component={AddExpenses} />

        <Stack.Screen name="Reports" component={Reports} />

        <Stack.Screen name="Support" component={Support} />
        <Stack.Screen name="Request" component={Request} />
        <Stack.Screen name="FAQ" component={FAQ} />
        <Stack.Screen name="AgentChat" component={AgentChat} />

        <Stack.Screen name="MyProfile" component={MyProfile} />
        <Stack.Screen name="EditProfile" component={EditProfile} />

        <Stack.Screen name="Notification" component={Notification} />

        <Stack.Screen name="CoomingSoon" component={CommingSoon} />

        <Stack.Screen name="BankAccount" component={BankAccount} />
        <Stack.Screen name="AddBankAccount" component={AddBankAccount} />

        <Stack.Screen name="SendNotice" component={SendNotice} />

        <Stack.Screen name="FoodMenu" component={FoodMenu} />
        <Stack.Screen name="EditFoodMenu" component={EditFoodMenu} />
        <Stack.Screen name="SecurityDeposits" component={SecurityDeposits} />

        <Stack.Screen name="ImageViewer" component={ImageViewer} />

      </Stack.Navigator>
    </Suspense>
  );
}
