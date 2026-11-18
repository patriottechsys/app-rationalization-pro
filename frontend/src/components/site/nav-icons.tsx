import type { ComponentType } from "react";
import {
  ArrowsClockwiseIcon, BankIcon, ChartBarIcon, ChartScatterIcon, ChatCircleDotsIcon, CirclesThreeIcon, CurrencyDollarIcon, FlaskIcon, FoldersIcon,
  GridFourIcon, MapTrifoldIcon, PathIcon, PlugsIcon, PresentationChartIcon, RankingIcon, ShieldCheckIcon, SquaresFourIcon, StackIcon, StorefrontIcon,
  SwapIcon, TreeStructureIcon, WalletIcon, WarningIcon, WrenchIcon,
} from "@phosphor-icons/react/ssr";
import type { IconProps } from "@phosphor-icons/react";

// Icon names used in src/config/modules.ts and src/config/nav.ts, mapped to Phosphor components.
export const NAV_ICONS: Record<string, ComponentType<IconProps>> = {
  ArrowsClockwise: ArrowsClockwiseIcon, Bank: BankIcon, ChartBar: ChartBarIcon, ChartScatter: ChartScatterIcon, ChatCircleDots: ChatCircleDotsIcon,
  CirclesThree: CirclesThreeIcon, CurrencyDollar: CurrencyDollarIcon, Flask: FlaskIcon, Folders: FoldersIcon, GridFour: GridFourIcon,
  MapTrifold: MapTrifoldIcon, Path: PathIcon, Plugs: PlugsIcon, PresentationChart: PresentationChartIcon, Ranking: RankingIcon,
  ShieldCheck: ShieldCheckIcon, SquaresFour: SquaresFourIcon, Stack: StackIcon, Storefront: StorefrontIcon, Swap: SwapIcon,
  TreeStructure: TreeStructureIcon, Wallet: WalletIcon, Warning: WarningIcon, Wrench: WrenchIcon,
};
