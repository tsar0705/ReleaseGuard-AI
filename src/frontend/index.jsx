import React, { useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Link,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Strong,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Tag,
  Text,
  TextArea,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const SEVERITY_APPEARANCE = {
  CRITICAL: 'removed',
  HIGH: 'moved',
  MEDIUM: 'inprogress',
  LOW: 'default',
  UNKNOWN: 'new',
};

const VERDICT_APPEARANCE = {
  READY: 'success',
  'AT RISK': 'warning',
  'NOT READY': 'error',
  'INSUFFICIENT EVIDENCE': 'information',
};

const RISK_TYPE_LABELS = {
  BLOCKING_DEPENDENCY: 'Blocking Dependency',
  HIGH_PRIORITY_ISSUE: 'High-Priority Issue',
  OVERDUE_ISSUE: 'Overdue Issue',
  UNASSIGNED_WORK: 'Unassigned Work',
  INCOMPLETE_TESTING: 'Incomplete Testing',
  MISSING_EVIDENCE: 'Missing Evidence',
};

function MetricCard({ label, value, subtext }) {
  return (
    <Box
      backgroundColor="color.background.neutral"
      padding="space.150"
    >
      <Stack space="space.050">
        <Text>{label}</Text>
        <Heading size="medium">{String(value)}</Heading>
        {subtext ? <Text>{subtext}</Text> : null}
      </Stack>
    </Box>
  );
}

const App = () => {
  const [loadingContext, setLoadingContext] = useState(true);
  const [assessing, setAssessing] = useState(false);
  const [error, setError] = useState(null);

  const [projectKey, setProjectKey] = useState(null);
  const [versions, setVersions] = useState([]);
  const [selectedScope, setSelectedScope] = useState({
    label: 'All Recent Project Issues (up to 200)',
    value: 'ALL_RECENT',
  });

  const [assessment, setAssessment] = useState(null);
  const [previousAssessment, setPreviousAssessment] = useState(null);
  const [severityFilter, setSeverityFilter] = useState({ label: 'All Severities', value: 'ALL' });
  const [typeFilter, setTypeFilter] = useState({ label: 'All Risk Types', value: 'ALL' });
  const [copyStatus, setCopyStatus] = useState(null);

  const runAssessment = async (projKey, scopeOption) => {
    if (!projKey) return;
    setAssessing(true);
    setError(null);
    setCopyStatus(null);
    try {
      const res = await invoke('assessProjectRelease', {
        projectKey: projKey,
        versionId: scopeOption?.value || 'ALL_RECENT',
        scopeLabel: scopeOption?.label || `Project ${projKey}`,
      });
      if (!res?.ok) {
        setError(res?.errorMessage || 'Failed to assess release readiness.');
        setAssessment(null);
      } else {
        setAssessment((prev) => {
          if (prev && prev.scopeLabel === res.assessment.scopeLabel) {
            setPreviousAssessment(prev);
          } else {
            setPreviousAssessment(null);
          }
          return res.assessment;
        });
      }
    } catch (err) {
      setError(err?.message || 'Unexpected error communicating with Forge backend.');
    } finally {
      setAssessing(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoadingContext(true);
      setError(null);
      try {
        const res = await invoke('getProjectReleases');
        if (!mounted) return;
        if (!res?.ok) {
          setError(res?.errorMessage || 'Could not load Jira project context.');
          setLoadingContext(false);
          return;
        }
        setProjectKey(res.projectKey);
        const loadedVersions = Array.isArray(res.versions) ? res.versions : [];
        setVersions(loadedVersions);

        // Default to the latest unreleased version if one exists, otherwise All Recent Issues
        const firstUnreleased = loadedVersions.find((v) => !v.released && !v.archived);
        const initialScope = firstUnreleased
          ? {
              label: `Version: ${firstUnreleased.name}`,
              value: firstUnreleased.id,
            }
          : {
              label: `Project ${res.projectKey} — Recent Issues (up to 200)`,
              value: 'ALL_RECENT',
            };
        setSelectedScope(initialScope);
        setLoadingContext(false);
        await runAssessment(res.projectKey, initialScope);
      } catch (err) {
        if (!mounted) return;
        setError(err?.message || 'Failed to initialize ReleaseGuard AI.');
        setLoadingContext(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const scopeOptions = useMemo(() => {
    const versionOpts = versions
      .filter((v) => !v.archived)
      .map((v) => ({
        label: `Version: ${v.name}${v.released ? ' (Released)' : ''}`,
        value: v.id,
      }));
    return [
      ...versionOpts,
      {
        label: `Project ${projectKey || ''} — Recent Issues (up to 200)`,
        value: 'ALL_RECENT',
      },
    ];
  }, [versions, projectKey]);

  const filteredRisks = useMemo(() => {
    if (!assessment?.risks) return [];
    return assessment.risks.filter((r) => {
      if (severityFilter.value !== 'ALL' && r.severity !== severityFilter.value) {
        return false;
      }
      if (typeFilter.value !== 'ALL' && r.type !== typeFilter.value) {
        return false;
      }
      return true;
    });
  }, [assessment, severityFilter, typeFilter]);

  const riskTableRows = useMemo(() => {
    return filteredRisks.map((risk) => ({
      key: risk.id,
      cells: [
        {
          key: 'severity',
          content: (
            <Lozenge appearance={SEVERITY_APPEARANCE[risk.severity] || 'default'}>
              {risk.severity}
            </Lozenge>
          ),
        },
        {
          key: 'type',
          content: (
            <Stack space="space.050">
              <Text>
                <Strong>{RISK_TYPE_LABELS[risk.type] || risk.type}</Strong>
              </Text>
              <Tag text={risk.evidenceBasis} />
            </Stack>
          ),
        },
        {
          key: 'issues',
          content:
            risk.issueLinks && risk.issueLinks.length > 0 ? (
              <Stack space="space.050">
                {risk.issueLinks.map((link) => (
                  <Link key={link.key} href={link.url} openNewTab>
                    {link.key}
                  </Link>
                ))}
              </Stack>
            ) : risk.issueKeys && risk.issueKeys.length > 0 ? (
              <Text>{risk.issueKeys.join(', ')}</Text>
            ) : (
              <Text>Scope-wide</Text>
            ),
        },
        {
          key: 'evidence',
          content: (
            <Stack space="space.050">
              <Text>{risk.explanation}</Text>
              <Text>Evidence: {risk.observedEvidence}</Text>
            </Stack>
          ),
        },
        {
          key: 'action',
          content: <Text>{risk.recommendedAction}</Text>,
        },
      ],
    }));
  }, [filteredRisks]);

  const breakdownRows = useMemo(() => {
    if (!assessment?.scoreBreakdown) return [];
    return assessment.scoreBreakdown.map((item, idx) => ({
      key: `bd-${idx}`,
      cells: [
        { key: 'factor', content: <Text>{item.label}</Text> },
        { key: 'count', content: <Text>{String(item.count)}</Text> },
        { key: 'deduction', content: <Text>-{item.deduction} pts</Text> },
        { key: 'cap', content: <Text>-{item.maxPossible} pts max</Text> },
      ],
    }));
  }, [assessment]);

  const handleCopyReport = async () => {
    const text = assessment?.report?.formattedText;
    if (!text) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopyStatus('Report copied to clipboard.');
      } else {
        setCopyStatus('Clipboard API unavailable in this frame. Please copy from the report text box below.');
      }
    } catch {
      setCopyStatus('Browser blocked clipboard access. Please select and copy the text from the box below.');
    }
  };

  if (loadingContext) {
    return (
      <Box padding="space.300">
        <Inline space="space.150" alignBlock="center">
          <Spinner size="medium" />
          <Text>Loading Jira project context and release versions...</Text>
        </Inline>
      </Box>
    );
  }

  return (
    <Box padding="space.200">
      <Stack space="space.250">
        {/* Header */}
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Inline space="space.100" alignBlock="center">
              <Heading size="large">ReleaseGuard AI</Heading>
              <Tag text="Live Jira Cloud" color="blue" />
              {projectKey ? <Tag text={`Project: ${projectKey}`} /> : null}
            </Inline>
            <Text>Ship with evidence, not assumptions.</Text>
          </Stack>
        </Inline>

        {/* Controls */}
        <Box backgroundColor="color.background.neutral.subtle" padding="space.150">
          <Inline space="space.150" alignBlock="end" spread="space-between">
            <Box>
              <Stack space="space.050">
                <Text>
                  <Strong>Release Scope</Strong>
                </Text>
                <Select
                  options={scopeOptions}
                  value={selectedScope}
                  onChange={(option) => {
                    setSelectedScope(option);
                    runAssessment(projectKey, option);
                  }}
                  isDisabled={assessing}
                />
              </Stack>
            </Box>
            <Inline space="space.150" alignBlock="center">
              {assessment?.assessedAt ? (
                <Text>Last assessed: {new Date(assessment.assessedAt).toLocaleString()}</Text>
              ) : null}
              <Button
                appearance="primary"
                onClick={() => runAssessment(projectKey, selectedScope)}
                isLoading={assessing}
                isDisabled={!projectKey || assessing}
              >
                Reassess Release
              </Button>
            </Inline>
          </Inline>
        </Box>

        {/* Error State */}
        {error ? (
          <SectionMessage title="Unable to complete assessment" appearance="error">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {/* Assessing Spinner */}
        {assessing ? (
          <Box padding="space.200">
            <Inline space="space.150" alignBlock="center">
              <Spinner size="medium" />
              <Text>Analyzing Jira issues, dependencies, priorities, and testing status...</Text>
            </Inline>
          </Box>
        ) : null}

        {/* Main Assessment Content */}
        {!assessing && assessment ? (
          <Stack space="space.250">
            {/* Verdict Banner */}
            <SectionMessage
              title={`Release Verdict: ${assessment.verdict} — Score ${assessment.score}/100`}
              appearance={VERDICT_APPEARANCE[assessment.verdict] || 'information'}
            >
              <Stack space="space.100">
                <ProgressBar
                  ariaLabel={`Readiness score ${assessment.score} out of 100`}
                  value={assessment.score / 100}
                  appearance={assessment.score >= 80 && assessment.verdict === 'READY' ? 'success' : 'default'}
                />
                {assessment.activeGates.length > 0 ? (
                  <Text>
                    <Strong>Release Gate Triggered:</Strong> {assessment.activeGates[0].reason}
                    {assessment.activeGates.length > 1
                      ? ` (+${assessment.activeGates.length - 1} more)`
                      : ''}
                  </Text>
                ) : null}
                {assessment.report?.mainReasons?.map((reason, idx) => (
                  <Text key={`reason-${idx}`}>• {reason}</Text>
                ))}
              </Stack>
            </SectionMessage>

            {/* Reassessment Delta Banner */}
            {previousAssessment ? (
              <SectionMessage
                title="Changes Since Previous Assessment"
                appearance={
                  assessment.score > previousAssessment.score
                    ? 'success'
                    : assessment.score < previousAssessment.score
                    ? 'warning'
                    : 'information'
                }
              >
                <Text>
                  Verdict: {previousAssessment.verdict} → {assessment.verdict} | Score:{' '}
                  {previousAssessment.score} → {assessment.score} (
                  {assessment.score - previousAssessment.score >= 0 ? '+' : ''}
                  {assessment.score - previousAssessment.score}) | Blockers:{' '}
                  {previousAssessment.metrics.unresolvedBlockingDependencies} →{' '}
                  {assessment.metrics.unresolvedBlockingDependencies}
                </Text>
              </SectionMessage>
            ) : null}

            {/* Metric Cards */}
            <Inline space="space.150">
              <MetricCard
                label="Issues Analyzed"
                value={assessment.metrics.totalIssues}
                subtext={`${assessment.metrics.completedIssues} done / ${assessment.metrics.incompleteIssues} open`}
              />
              <MetricCard
                label="Unresolved Blockers"
                value={assessment.metrics.unresolvedBlockingDependencies}
                subtext="Inward blocking links"
              />
              <MetricCard
                label="Open High Priority"
                value={assessment.metrics.openHighPriorityIssues}
                subtext="Critical & High"
              />
              <MetricCard
                label="Overdue Issues"
                value={assessment.metrics.overdueIssues}
                subtext="Past due date"
              />
              <MetricCard
                label="Unassigned Open"
                value={assessment.metrics.unassignedOpenIssues}
                subtext="Missing owner"
              />
              <MetricCard
                label="Incomplete Testing"
                value={assessment.metrics.incompleteTestingIssues}
                subtext="QA / Test tasks"
              />
            </Inline>

            {/* Tabs */}
            <Tabs id="releaseguard-tabs">
              <TabList>
                <Tab>Risk Evidence ({assessment.risks.length})</Tab>
                <Tab>Decision Summary</Tab>
                <Tab>Scoring Methodology</Tab>
              </TabList>

              {/* Tab 1: Risk Evidence */}
              <TabPanel>
                <Stack space="space.150">
                  <Inline space="space.150">
                    <Select
                      options={[
                        { label: 'All Severities', value: 'ALL' },
                        { label: 'CRITICAL', value: 'CRITICAL' },
                        { label: 'HIGH', value: 'HIGH' },
                        { label: 'MEDIUM', value: 'MEDIUM' },
                        { label: 'UNKNOWN', value: 'UNKNOWN' },
                      ]}
                      value={severityFilter}
                      onChange={setSeverityFilter}
                    />
                    <Select
                      options={[
                        { label: 'All Risk Types', value: 'ALL' },
                        { label: 'Blocking Dependency', value: 'BLOCKING_DEPENDENCY' },
                        { label: 'High-Priority Issue', value: 'HIGH_PRIORITY_ISSUE' },
                        { label: 'Overdue Issue', value: 'OVERDUE_ISSUE' },
                        { label: 'Unassigned Work', value: 'UNASSIGNED_WORK' },
                        { label: 'Incomplete Testing', value: 'INCOMPLETE_TESTING' },
                        { label: 'Missing Evidence', value: 'MISSING_EVIDENCE' },
                      ]}
                      value={typeFilter}
                      onChange={setTypeFilter}
                    />
                  </Inline>

                  {riskTableRows.length === 0 ? (
                    <SectionMessage title="No matching risks found" appearance="success">
                      <Text>
                        {assessment.risks.length === 0
                          ? 'No release risks were detected in the selected Jira scope.'
                          : 'No risks match the active severity and type filters.'}
                      </Text>
                    </SectionMessage>
                  ) : (
                    <DynamicTable
                      head={{
                        cells: [
                          { key: 'severity', content: 'Severity', isSortable: true, width: 12 },
                          { key: 'type', content: 'Risk & Basis', width: 20 },
                          { key: 'issues', content: 'Jira Issue(s)', width: 14 },
                          { key: 'evidence', content: 'Explanation & Observed Evidence', width: 32 },
                          { key: 'action', content: 'Recommended Next Action', width: 22 },
                        ],
                      }}
                      rows={riskTableRows}
                      rowsPerPage={10}
                      defaultPage={1}
                    />
                  )}
                </Stack>
              </TabPanel>

              {/* Tab 2: Decision Summary */}
              <TabPanel>
                <Stack space="space.200">
                  <Inline spread="space-between" alignBlock="center">
                    <Heading size="small">Deterministic Release Decision Report</Heading>
                    <Button appearance="default" onClick={handleCopyReport}>
                      Copy Report
                    </Button>
                  </Inline>
                  {copyStatus ? <Text>{copyStatus}</Text> : null}

                  <Stack space="space.100">
                    <Text>
                      <Strong>Highest-Priority Actions:</Strong>
                    </Text>
                    {assessment.report.highestPriorityActions.length > 0 ? (
                      assessment.report.highestPriorityActions.map((act, i) => (
                        <Text key={`act-${i}`}>{i + 1}. {act}</Text>
                      ))
                    ) : (
                      <Text>No immediate remediation actions required.</Text>
                    )}
                  </Stack>

                  {assessment.evidenceLimitations.length > 0 ? (
                    <SectionMessage title="Evidence Limitations" appearance="warning">
                      <Stack space="space.050">
                        {assessment.evidenceLimitations.map((lim, i) => (
                          <Text key={`lim-${i}`}>• {lim}</Text>
                        ))}
                      </Stack>
                    </SectionMessage>
                  ) : null}

                  <TextArea
                    label="Copyable Decision Summary"
                    value={assessment.report.formattedText}
                    isReadOnly
                  />
                </Stack>
              </TabPanel>

              {/* Tab 3: Scoring Methodology */}
              <TabPanel>
                <Stack space="space.150">
                  <Text>
                    ReleaseGuard AI uses a deterministic, rules-based scoring model starting at 100 points.
                    Critical blockers and Critical/Highest-priority open issues trigger a hard release gate
                    that prevents a READY verdict regardless of numerical score.
                  </Text>
                  {breakdownRows.length > 0 ? (
                    <DynamicTable
                      caption="Score Deductions Applied"
                      head={{
                        cells: [
                          { key: 'factor', content: 'Risk Factor' },
                          { key: 'count', content: 'Count' },
                          { key: 'deduction', content: 'Deduction' },
                          { key: 'cap', content: 'Category Cap' },
                        ],
                      }}
                      rows={breakdownRows}
                    />
                  ) : (
                    <SectionMessage title="Perfect Score (100/100)" appearance="success">
                      <Text>No score deductions were applied.</Text>
                    </SectionMessage>
                  )}
                  <Text>
                    Disclaimer: Readiness scores reflect tracked Jira issue evidence only and do not predict
                    actual production incidents or guarantee successful deployments.
                  </Text>
                </Stack>
              </TabPanel>
            </Tabs>
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
