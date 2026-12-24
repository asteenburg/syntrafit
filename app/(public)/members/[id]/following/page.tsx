import PublicFollowList from "@/components/members/PublicFollowList";

export default async function PublicMemberFollowingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <PublicFollowList memberId={id} listType="following" />;
}
