import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Title, Tabs, SimpleGrid, Paper, Text, Table, Badge, Button, Group,
  Select, TextInput, Loader, Center, Code, Stack, Divider,
} from '@mantine/core'
import * as api from '../../api'

interface WorkerStats {
  by_state: Record<string, number>
  by_queue: Record<string, number>
}

interface Job {
  id: number
  state: string
  queue: string
  worker: string
  args: Record<string, unknown>
  attempt: number
  max_attempts: number
  errors: unknown[] | null
  inserted_at: string
  attempted_at: string | null
  completed_at: string | null
  scheduled_at: string | null
  meta?: Record<string, unknown> | null
  tags?: string[] | null
}

interface Props {
  token: string
}

const JOB_STATES = ['available', 'scheduled', 'executing', 'completed', 'retryable', 'discarded', 'cancelled']

const STATE_COLORS: Record<string, string> = {
  available: 'blue',
  scheduled: 'violet',
  executing: 'orange',
  completed: 'green',
  retryable: 'red',
  discarded: 'gray',
  cancelled: 'dark',
}

export function WorkersView({ token }: Props) {
  const { t } = useTranslation()

  const [tab, setTab] = useState<string | null>('overview')

  // Stats
  const [stats, setStats] = useState<WorkerStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)

  // Jobs
  const [jobs, setJobs] = useState<Job[]>([])
  const [jobsTotal, setJobsTotal] = useState(0)
  const [jobsLoading, setJobsLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [filterState, setFilterState] = useState<string | null>(null)
  const [filterQueue, setFilterQueue] = useState<string | null>(null)
  const [filterWorker, setFilterWorker] = useState('')

  // Détail job
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)

  const loadStats = useCallback(async () => {
    setStatsLoading(true)
    const r = await api.getWorkerStats(token)
    if (r.status === 200) setStats(r.body)
    setStatsLoading(false)
  }, [token])

  const loadJobs = useCallback(async () => {
    setJobsLoading(true)
    const filters: { state?: string; queue?: string; worker?: string } = {}
    if (filterState) filters.state = filterState
    if (filterQueue) filters.queue = filterQueue
    if (filterWorker) filters.worker = filterWorker
    const r = await api.listWorkerJobs(token, page, 50, filters)
    if (r.status === 200 && r.body) {
      setJobs(r.body.jobs ?? [])
      setJobsTotal(r.body.total ?? 0)
    }
    setJobsLoading(false)
  }, [token, page, filterState, filterQueue, filterWorker])

  useEffect(() => { loadStats() }, [loadStats])
  useEffect(() => { if (tab === 'jobs') loadJobs() }, [tab, loadJobs])

  async function handleCancel(jobId: number) {
    if (!window.confirm(t('workers.confirm_cancel'))) return
    const r = await api.cancelWorkerJob(token, jobId)
    if (r.status === 200) { loadJobs(); loadStats() }
  }

  async function handleRetry(jobId: number) {
    const r = await api.retryWorkerJob(token, jobId)
    if (r.status === 200) { loadJobs(); loadStats() }
  }

  async function handlePurge(state: string) {
    if (!window.confirm(t('workers.confirm_purge', { state }))) return
    const r = await api.purgeWorkerJobs(token, state)
    if (r.status === 200) { loadJobs(); loadStats() }
  }

  async function handlePauseQueue(queue: string) {
    await api.pauseQueue(token, queue)
    loadStats()
  }

  async function handleResumeQueue(queue: string) {
    await api.resumeQueue(token, queue)
    loadStats()
  }

  async function viewJobDetail(jobId: number) {
    const r = await api.getWorkerJob(token, jobId)
    if (r.status === 200) {
      setSelectedJob(r.body)
      setTab('detail')
    }
  }

  function filterByState(state: string) {
    setFilterState(state)
    setPage(1)
    setTab('jobs')
  }

  function formatDate(d: string | null) {
    if (!d) return '—'
    return new Date(d).toLocaleString()
  }

  function shortWorker(w: string) {
    const parts = w.split('.')
    return parts[parts.length - 1]
  }

  return (
    <div>
      <Title order={2} mb="lg">{t('workers.title')}</Title>

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md">
          <Tabs.Tab value="overview">{t('workers.tab_overview')}</Tabs.Tab>
          <Tabs.Tab value="jobs">{t('workers.tab_jobs')}</Tabs.Tab>
          {selectedJob && <Tabs.Tab value="detail">{t('workers.tab_detail')}</Tabs.Tab>}
        </Tabs.List>

        {/* ---- Vue d'ensemble ---- */}
        <Tabs.Panel value="overview">
          {statsLoading ? (
            <Center h={200}><Loader /></Center>
          ) : !stats ? (
            <Text c="red">{t('common.error')}</Text>
          ) : (
            <Stack gap="lg">
              <Title order={4}>{t('workers.by_state')}</Title>
              <SimpleGrid cols={{ base: 2, sm: 4, md: 7 }}>
                {JOB_STATES.map((state) => (
                  <Paper
                    key={state}
                    shadow="sm"
                    p="md"
                    withBorder
                    style={{ cursor: 'pointer', borderLeft: `4px solid var(--mantine-color-${STATE_COLORS[state]}-6)` }}
                    onClick={() => filterByState(state)}
                  >
                    <Text size="xl" fw={700}>{stats.by_state[state] ?? 0}</Text>
                    <Text size="xs" c="dimmed">{t(`workers.states.${state}`)}</Text>
                  </Paper>
                ))}
              </SimpleGrid>

              <Title order={4}>{t('workers.queues')}</Title>
              {Object.entries(stats.by_queue).length === 0 ? (
                <Text c="dimmed">{t('common.no_data')}</Text>
              ) : (
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{t('workers.queue_name')}</Table.Th>
                      <Table.Th>{t('workers.job_count')}</Table.Th>
                      <Table.Th>{t('common.actions')}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {Object.entries(stats.by_queue).map(([queue, count]) => (
                      <Table.Tr key={queue}>
                        <Table.Td><Code>{queue}</Code></Table.Td>
                        <Table.Td>{count}</Table.Td>
                        <Table.Td>
                          <Group gap={4}>
                            <Button size="xs" variant="light" onClick={() => { setFilterQueue(queue); setFilterState(null); setPage(1); setTab('jobs') }}>
                              {t('workers.view_jobs')}
                            </Button>
                            <Button size="xs" variant="light" color="yellow" onClick={() => handlePauseQueue(queue)}>
                              ⏸ {t('workers.pause')}
                            </Button>
                            <Button size="xs" variant="light" color="green" onClick={() => handleResumeQueue(queue)}>
                              ▶ {t('workers.resume')}
                            </Button>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              )}

              <Title order={4}>{t('workers.maintenance')}</Title>
              <Group gap="xs">
                <Button size="xs" variant="light" onClick={() => handlePurge('completed')}>🧹 {t('workers.purge_completed')}</Button>
                <Button size="xs" variant="light" onClick={() => handlePurge('cancelled')}>🧹 {t('workers.purge_cancelled')}</Button>
                <Button size="xs" variant="light" onClick={() => handlePurge('discarded')}>🧹 {t('workers.purge_discarded')}</Button>
                <Button size="xs" variant="light" color="blue" onClick={() => loadStats()}>🔄 {t('workers.refresh')}</Button>
              </Group>
            </Stack>
          )}
        </Tabs.Panel>

        {/* ---- Liste des jobs ---- */}
        <Tabs.Panel value="jobs">
          <Group mb="md" gap="xs">
            <Select
              placeholder={t('workers.all_states')}
              value={filterState}
              onChange={(v) => { setFilterState(v); setPage(1) }}
              data={JOB_STATES.map((s) => ({ value: s, label: t(`workers.states.${s}`) }))}
              clearable
              w={160}
              size="xs"
            />
            <Select
              placeholder={t('workers.all_queues')}
              value={filterQueue}
              onChange={(v) => { setFilterQueue(v); setPage(1) }}
              data={stats ? Object.keys(stats.by_queue).map((q) => ({ value: q, label: q })) : []}
              clearable
              w={160}
              size="xs"
            />
            <TextInput
              placeholder={t('workers.filter_worker')}
              value={filterWorker}
              onChange={(e) => { setFilterWorker(e.currentTarget.value); setPage(1) }}
              size="xs"
              w={200}
            />
            <Button size="xs" variant="light" onClick={loadJobs}>🔄 {t('workers.refresh')}</Button>
            <Text size="sm" c="dimmed">{jobsTotal} {t('workers.total_jobs')}</Text>
          </Group>

          {jobsLoading ? (
            <Center h={200}><Loader /></Center>
          ) : (
            <>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>ID</Table.Th>
                    <Table.Th>{t('workers.worker')}</Table.Th>
                    <Table.Th>{t('workers.queue_name')}</Table.Th>
                    <Table.Th>{t('workers.state')}</Table.Th>
                    <Table.Th>{t('workers.attempts')}</Table.Th>
                    <Table.Th>{t('workers.inserted')}</Table.Th>
                    <Table.Th>{t('common.actions')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {jobs.map((job) => (
                    <Table.Tr key={job.id}>
                      <Table.Td>{job.id}</Table.Td>
                      <Table.Td><Code>{shortWorker(job.worker)}</Code></Table.Td>
                      <Table.Td><Code>{job.queue}</Code></Table.Td>
                      <Table.Td>
                        <Badge color={STATE_COLORS[job.state] || 'gray'} variant="light">
                          {t(`workers.states.${job.state}`)}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{job.attempt}/{job.max_attempts}</Table.Td>
                      <Table.Td><Text size="xs">{formatDate(job.inserted_at)}</Text></Table.Td>
                      <Table.Td>
                        <Group gap={4}>
                          <Button size="xs" variant="subtle" onClick={() => viewJobDetail(job.id)}>🔍</Button>
                          {['available', 'scheduled', 'retryable'].includes(job.state) && (
                            <Button size="xs" variant="light" color="red" onClick={() => handleCancel(job.id)}>✕</Button>
                          )}
                          {['retryable', 'discarded', 'cancelled'].includes(job.state) && (
                            <Button size="xs" variant="light" onClick={() => handleRetry(job.id)}>↻</Button>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
              <Group justify="center" mt="md">
                <Button variant="default" size="xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  ← {t('common.previous')}
                </Button>
                <Badge variant="default">{t('common.page')} {page}</Badge>
                <Button variant="default" size="xs" disabled={jobs.length < 50} onClick={() => setPage((p) => p + 1)}>
                  {t('common.next')} →
                </Button>
              </Group>
            </>
          )}
        </Tabs.Panel>

        {/* ---- Détail d'un job ---- */}
        <Tabs.Panel value="detail">
          {!selectedJob ? (
            <Text c="dimmed">{t('workers.no_job_selected')}</Text>
          ) : (
            <Stack gap="md" maw={800}>
              <Button size="xs" variant="subtle" onClick={() => setTab('jobs')} w="fit-content">
                ← {t('workers.back_to_list')}
              </Button>
              <Title order={3}>Job #{selectedJob.id}</Title>

              <SimpleGrid cols={2}>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.worker')}</Text>
                  <Code>{selectedJob.worker}</Code>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.queue_name')}</Text>
                  <Code>{selectedJob.queue}</Code>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.state')}</Text>
                  <Badge color={STATE_COLORS[selectedJob.state] || 'gray'} variant="light">
                    {t(`workers.states.${selectedJob.state}`)}
                  </Badge>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.attempts')}</Text>
                  <Text>{selectedJob.attempt}/{selectedJob.max_attempts}</Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.inserted')}</Text>
                  <Text size="sm">{formatDate(selectedJob.inserted_at)}</Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.attempted_at')}</Text>
                  <Text size="sm">{formatDate(selectedJob.attempted_at)}</Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.completed_at')}</Text>
                  <Text size="sm">{formatDate(selectedJob.completed_at)}</Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase">{t('workers.scheduled_at')}</Text>
                  <Text size="sm">{formatDate(selectedJob.scheduled_at)}</Text>
                </div>
              </SimpleGrid>

              <Divider />
              <Title order={5}>{t('workers.args')}</Title>
              <Code block>{JSON.stringify(selectedJob.args, null, 2)}</Code>

              <Title order={5}>{t('workers.errors')}</Title>
              {selectedJob.errors && Array.isArray(selectedJob.errors) && selectedJob.errors.length > 0 ? (
                <Stack gap="xs">
                  {selectedJob.errors.map((err, i) => (
                    <Code key={i} block color="red">
                      {typeof err === 'string' ? err : JSON.stringify(err, null, 2)}
                    </Code>
                  ))}
                </Stack>
              ) : (
                <Text c="dimmed" size="sm">{t('workers.no_errors')}</Text>
              )}

              {selectedJob.meta && Object.keys(selectedJob.meta).length > 0 && (
                <>
                  <Title order={5}>{t('workers.meta')}</Title>
                  <Code block>{JSON.stringify(selectedJob.meta, null, 2)}</Code>
                </>
              )}

              <Group gap="xs">
                {['available', 'scheduled', 'retryable'].includes(selectedJob.state) && (
                  <Button size="xs" color="red" onClick={() => handleCancel(selectedJob.id)}>{t('workers.cancel')}</Button>
                )}
                {['retryable', 'discarded', 'cancelled'].includes(selectedJob.state) && (
                  <Button size="xs" onClick={() => handleRetry(selectedJob.id)}>{t('workers.retry')}</Button>
                )}
              </Group>
            </Stack>
          )}
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
