import { createSupabaseBrowser } from '@/app/lib/supabase'
import type { Database } from '@/app/lib/supabase'

// Type definitions
type Project = Database['public']['Tables']['projects']['Row']
type ProjectInsert = Database['public']['Tables']['projects']['Insert']
type ProjectUpdate = Database['public']['Tables']['projects']['Update']

// For creating projects, user_id is added automatically
export type ProjectCreateInput = Omit<ProjectInsert, 'user_id'>

/**
 * Projects API - Simple CRUD operations for projects
 */
export const projectsApi = {
  /**
   * Fetch all projects for the current user
   */
  async list(): Promise<Project[]> {
    const supabase = createSupabaseBrowser()

    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Get a single project by ID
   */
  async get(id: string): Promise<Project> {
    const supabase = createSupabaseBrowser()

    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  /**
   * Create a new project
   */
  async create(project: ProjectCreateInput): Promise<Project> {
    const supabase = createSupabaseBrowser()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('projects')
      .insert({
        ...project,
        user_id: user.id
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Update an existing project
   */
  async update(id: string, updates: ProjectUpdate): Promise<Project> {
    const supabase = createSupabaseBrowser()

    const { data, error } = await supabase
      .from('projects')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Delete a project
   */
  async delete(id: string): Promise<void> {
    const supabase = createSupabaseBrowser()

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  /**
   * Save generated files for a project (UPSERT - merges with existing files)
   */
  async saveGeneratedFiles(projectId: string, files: Record<string, string>, replaceAll: boolean = false): Promise<void> {
    const supabase = createSupabaseBrowser()

    if (replaceAll) {
      // REPLACE MODE: Delete all existing files (for new project creation)
      console.log(`🗑️  [DB] REPLACE MODE: Deleting all existing files for project: ${projectId}`)

      const { error: deleteError } = await supabase
        .from('project_files' as any)
        .delete()
        .eq('project_id', projectId)

      if (deleteError) {
        console.error('❌ [DB] Delete failed:', deleteError)
        throw deleteError
      }

      console.log(`✅ [DB] Deleted old files successfully`)
    } else {
      // MERGE MODE: Keep existing files, only update/add new ones (for iterative updates)
      console.log(`🔄 [DB] MERGE MODE: Updating/adding ${Object.keys(files).length} files`)
    }

    // Convert files object to array of rows
    const fileRows = Object.entries(files).map(([filePath, fileContent]) => ({
      project_id: projectId,
      file_path: filePath,
      file_content: fileContent,
      updated_at: new Date().toISOString()
    }))

    console.log(`💾 [DB] Upserting ${fileRows.length} files:`, fileRows.map(f => f.file_path).sort())

    // UPSERT: Insert new files or update existing ones (merge mode)
    const { error } = await supabase
      .from('project_files' as any)
      .upsert(fileRows, {
        onConflict: 'project_id,file_path'  // Update if file exists, insert if new
      })

    if (error) {
      console.error('❌ [DB] Upsert failed:', error)
      throw error
    }

    console.log(`✅ [DB] ${replaceAll ? 'Replaced' : 'Merged'} ${fileRows.length} files successfully`)
  },

  /**
   * Load generated files for a project
   */
  async loadGeneratedFiles(projectId: string): Promise<Record<string, string>> {
    const supabase = createSupabaseBrowser()

    const { data, error } = await supabase
      .from('project_files')
      .select('file_path, file_content')
      .eq('project_id', projectId)

    if (error) throw error

    // Convert array to object
    const files: Record<string, string> = {}
    data?.forEach(row => {
      files[row.file_path] = row.file_content
    })

    return files
  },

  /**
   * Save a chat message for a project
   */
  async saveChatMessage(
    projectId: string,
    messageType: 'user' | 'ai',
    content: string,
    actions?: any
  ): Promise<void> {
    const supabase = createSupabaseBrowser()

    const { error } = await supabase
      .from('chat_messages')
      .insert({
        project_id: projectId,
        message_type: messageType,
        content,
        actions: actions || null
      })

    if (error) throw error
  },

  /**
   * Load chat messages for a project
   */
  async loadChatMessages(projectId: string): Promise<Array<{
    id: string
    type: 'user' | 'ai'
    content: string
    actions?: any
  }>> {
    const supabase = createSupabaseBrowser()

    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, message_type, content, actions')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true })

    if (error) throw error

    // Map to chat message format
    return data?.map(row => ({
      id: row.id,
      type: row.message_type as 'user' | 'ai',
      content: row.content,
      actions: row.actions
    })) || []
  },

  /**
   * Update project context (parsed intent and suggested components)
   */
  async updateProjectContext(
    projectId: string,
    parsedIntent: any,
    suggestedComponents: string[]
  ): Promise<void> {
    const supabase = createSupabaseBrowser()

    const { error } = await supabase
      .from('projects')
      .update({
        parsed_intent: parsedIntent,
        suggested_components: suggestedComponents,
        updated_at: new Date().toISOString()
      })
      .eq('id', projectId)

    if (error) throw error
  }
}
