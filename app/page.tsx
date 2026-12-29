"use client";
import {HubProvider} from '@/features/shared/provider';
import {PhaseSync} from '@/features/integrations/phase-panel';
import {Notebook} from '@/features/daily-plan/notebook';
import {Workbench} from '@/features/daily-plan/workbench';
export default function Planner(){return <HubProvider><PhaseSync/><Workbench><Notebook/></Workbench></HubProvider>;}
