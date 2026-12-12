import { ToastContainer } from './components/common/ToastContainer';
import { AppShell } from './components/layout/AppShell';
import { DemoStateProvider, useDemoState } from './context/DemoStateContext';
import { CasesModule } from './modules/CasesModule';
import { FraudCentreModule } from './modules/FraudCentreModule';
import { LiveCallsModule } from './modules/LiveCallsModule';
import { OverviewModule } from './modules/OverviewModule';
import { SignalDemoModule } from './modules/SignalDemoModule';
import { TradingAlertsModule } from './modules/TradingAlertsModule';
import { TrainingSimulatorModule } from './modules/TrainingSimulatorModule';
import { TrustCentreModule } from './modules/TrustCentreModule';
import { VerificationModule } from './modules/VerificationModule';

function ActiveModuleView() {
  const { activeModule } = useDemoState();

  switch (activeModule) {
    case 'overview':
      return <OverviewModule />;
    case 'live-calls':
      return <LiveCallsModule />;
    case 'verification':
      return <VerificationModule />;
    case 'fraud-centre':
      return <FraudCentreModule />;
    case 'trading-alerts':
      return <TradingAlertsModule />;
    case 'cases':
      return <CasesModule />;
    case 'training':
      return <TrainingSimulatorModule />;
    case 'signal-demo':
      return <SignalDemoModule />;
    case 'trust-centre':
      return <TrustCentreModule />;
    default:
      return <OverviewModule />;
  }
}

export function App() {
  return (
    <DemoStateProvider>
      <AppShell>
        <ActiveModuleView />
      </AppShell>
      <ToastContainer />
    </DemoStateProvider>
  );
}

export default App;
