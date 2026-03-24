export const CHAT_THREADS_QUERY = `
  query ChatThreads($pagination: PaginationDto, $sort: SortDto) {
    chatThreads(pagination: $pagination, sort: $sort) {
      data {
        id
        title
        createdAt
        updatedAt
      }
      pagination {
        pageNo
        pageSize
        totalRecords
      }
    }
  }
`;

export const CHAT_THREAD_BY_ID_QUERY = `
  query ChatThread($id: String!, $pagination: PaginationDto) {
    chatThread(id: $id) {
        messages(pagination: $pagination) {
            content
            createdAt
            downVoted
            feedback
            format
            id
            role
            sessionId
            threadId
            traceId
            upVoted
        }
        title
        updatedAt
        createdAt
    }
}
`;
